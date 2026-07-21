import {
  clearSessionCookie,
  createSessionToken,
  generateOtp,
  hashSecret,
  normalizeEmail,
  parseCookies,
  safeRedirect,
  secretsMatch,
  sessionCookie,
} from './auth-v2.js';

const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_HOUR = 5;

function requiredSecret(env, key) {
  const value = env[key];
  if (!value || value.length < 32) throw new Error(`${key} must contain at least 32 characters when AUTH_V2_ENABLED=true`);
  return value;
}

function ipHash(req, pepper) {
  return hashSecret(req.ip || req.socket?.remoteAddress || 'unknown', pepper);
}

function cookieOptions(env) {
  const days = Math.max(1, Math.min(90, Number.parseInt(env.SESSION_TTL_DAYS || '30', 10) || 30));
  return { secure: env.NODE_ENV === 'production', maxAgeSeconds: days * 86400, days };
}

export function createAuthV2({ db, env = process.env, sendEmail, buildEmail }) {
  if (!db) throw new Error('DATABASE_URL is required when AUTH_V2_ENABLED=true');
  const otpPepper = requiredSecret(env, 'OTP_PEPPER');
  const sessionSecret = requiredSecret(env, 'SESSION_SECRET');
  const cookie = cookieOptions(env);

  async function resolveSession(req) {
    const raw = parseCookies(req.headers.cookie).ielts_session_v2;
    if (!raw) return null;
    const tokenHash = hashSecret(raw, sessionSecret);
    const result = await db.query(`
      SELECT s.id AS session_id, u.id, u.email, u.name, u.email_verified,
             u.onboarding_completed, s.expires_at
      FROM auth_sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at > NOW()
    `, [tokenHash]);
    const user = result.rows[0] || null;
    if (user) {
      db.query('UPDATE auth_sessions SET last_seen_at=NOW() WHERE id=$1 AND last_seen_at < NOW() - INTERVAL \'15 minutes\'', [user.session_id]).catch(() => {});
    }
    return user;
  }

  async function requireSession(req, res, next) {
    try {
      const user = await resolveSession(req);
      if (!user) return res.status(401).json({ error: 'Authentication required.' });
      req.authUser = user;
      req.userEmail = user.email;
      req.userId = user.id;
      next();
    } catch {
      res.status(503).json({ error: 'Authentication service unavailable.' });
    }
  }

  function checkRequestOrigin(req, res, next) {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
    const fetchSite = req.get('sec-fetch-site');
    if (fetchSite && !['same-origin', 'same-site', 'none'].includes(fetchSite)) {
      return res.status(403).json({ error: 'Cross-site request rejected.' });
    }
    const origin = req.get('origin');
    if (!origin) return next();
    const allowed = new Set([env.APP_URL, 'http://localhost:3000', 'http://localhost:3001'].filter(Boolean).map(v => new URL(v).origin));
    if (!allowed.has(origin)) return res.status(403).json({ error: 'Request origin not permitted.' });
    next();
  }

  async function issueSession(client, userId) {
    const token = createSessionToken();
    await client.query(`
      INSERT INTO auth_sessions (user_id, token_hash, expires_at)
      VALUES ($1, $2, NOW() + ($3 || ' days')::INTERVAL)
    `, [userId, hashSecret(token, sessionSecret), String(cookie.days)]);
    return token;
  }

  async function sendCode(req, res) {
    const email = normalizeEmail(req.body?.email);
    const honeypot = req.body?.company_website;
    if (honeypot) return res.status(400).json({ error: 'Unable to process request.' });
    if (!email) return res.status(400).json({ error: 'Enter a valid email address.' });

    const fingerprint = ipHash(req, otpPepper);
    const recent = await db.query(`
      SELECT COUNT(*)::int AS total, MAX(last_sent_at) AS last_sent_at
      FROM email_verifications
      WHERE (email_normalized=$1 OR ip_hash=$2) AND created_at > NOW() - INTERVAL '1 hour'
    `, [email, fingerprint]);
    const total = recent.rows[0]?.total || 0;
    if (total >= MAX_SENDS_PER_HOUR) return res.status(429).json({ error: 'Too many codes requested. Please try again later.' });

    const pair = await db.query(`
      SELECT send_count, last_sent_at FROM email_verifications
      WHERE email_normalized=$1 AND ip_hash=$2
      ORDER BY created_at DESC LIMIT 1
    `, [email, fingerprint]);
    if (pair.rows[0]) {
      const cooldown = Math.min(300, 30 * (2 ** Math.min(pair.rows[0].send_count - 1, 3)));
      const elapsed = (Date.now() - new Date(pair.rows[0].last_sent_at).getTime()) / 1000;
      if (elapsed < cooldown) return res.status(429).json({ error: `Please wait ${Math.ceil(cooldown - elapsed)} seconds before requesting another code.`, retry_after: Math.ceil(cooldown - elapsed) });
    }

    const code = generateOtp();
    const codeHash = hashSecret(`${email}:${code}`, otpPepper);
    await db.query('UPDATE email_verifications SET used_at=NOW() WHERE email_normalized=$1 AND used_at IS NULL', [email]);
    await db.query(`
      INSERT INTO email_verifications (email_normalized, code_hash, expires_at, ip_hash, send_count)
      VALUES ($1, $2, NOW() + INTERVAL '10 minutes', $3, $4)
    `, [email, codeHash, fingerprint, (pair.rows[0]?.send_count || 0) + 1]);

    try {
      await sendEmail(email, 'Your IELTS Lab verification code', buildEmail(code), undefined,
        `Your IELTS Lab verification code is ${code}. It expires in ${OTP_TTL_MINUTES} minutes. If you did not request this email, you can ignore it.`);
    } catch (error) {
      await db.query('UPDATE email_verifications SET used_at=NOW() WHERE email_normalized=$1 AND code_hash=$2', [email, codeHash]).catch(() => {});
      throw error;
    }
    res.json({ success: true, expires_in: OTP_TTL_MINUTES * 60, resend_after: 30 });
  }

  async function verifyCode(req, res) {
    const email = normalizeEmail(req.body?.email);
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!email || !/^\d{6}$/.test(code)) return res.status(400).json({ error: 'Enter the six-digit code.' });

    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const found = await client.query(`
        SELECT * FROM email_verifications
        WHERE email_normalized=$1 AND used_at IS NULL
        ORDER BY created_at DESC LIMIT 1 FOR UPDATE
      `, [email]);
      const record = found.rows[0];
      if (!record || new Date(record.expires_at) <= new Date()) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'This code has expired. Request a new code.' });
      }
      if (record.attempt_count >= MAX_ATTEMPTS) {
        await client.query('UPDATE email_verifications SET used_at=NOW() WHERE id=$1', [record.id]);
        await client.query('COMMIT');
        return res.status(429).json({ error: 'Too many incorrect attempts. Request a new code.' });
      }
      if (!secretsMatch(`${email}:${code}`, record.code_hash, otpPepper)) {
        const attempts = record.attempt_count + 1;
        await client.query('UPDATE email_verifications SET attempt_count=$2, used_at=CASE WHEN $2 >= $3 THEN NOW() ELSE used_at END WHERE id=$1', [record.id, attempts, MAX_ATTEMPTS]);
        await client.query('COMMIT');
        return res.status(400).json({ error: attempts >= MAX_ATTEMPTS ? 'Too many incorrect attempts. Request a new code.' : 'Incorrect code. Please try again.', attempts_remaining: Math.max(0, MAX_ATTEMPTS - attempts) });
      }

      await client.query('UPDATE email_verifications SET used_at=NOW() WHERE id=$1', [record.id]);
      const existing = await client.query('SELECT id FROM users WHERE email_normalized=$1 OR LOWER(BTRIM(email))=$1 ORDER BY id LIMIT 1 FOR UPDATE', [email]);
      let userId;
      if (existing.rows[0]) {
        userId = existing.rows[0].id;
        await client.query('UPDATE users SET email_normalized=$2, email_verified=TRUE, last_login_at=NOW(), updated_at=NOW() WHERE id=$1', [userId, email]);
      } else {
        const created = await client.query('INSERT INTO users (email,email_normalized,email_verified,last_login_at) VALUES ($1,$1,TRUE,NOW()) RETURNING id', [email]);
        userId = created.rows[0].id;
      }
      await client.query('UPDATE auth_sessions SET revoked_at=NOW() WHERE user_id=$1 AND revoked_at IS NULL', [userId]);
      const token = await issueSession(client, userId);
      const user = await client.query('SELECT onboarding_completed FROM users WHERE id=$1', [userId]);
      await client.query('COMMIT');
      res.setHeader('Set-Cookie', sessionCookie(token, cookie));
      res.json({ success: true, onboarding_completed: Boolean(user.rows[0]?.onboarding_completed), next: safeRedirect(req.body?.next) });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async function logout(req, res) {
    const raw = parseCookies(req.headers.cookie).ielts_session_v2;
    if (raw) await db.query('UPDATE auth_sessions SET revoked_at=NOW() WHERE token_hash=$1', [hashSecret(raw, sessionSecret)]).catch(() => {});
    res.setHeader('Set-Cookie', clearSessionCookie(cookie));
    res.json({ success: true });
  }

  async function me(req, res) {
    const user = await resolveSession(req);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });
    res.json({ user: { name: user.name, email: user.email, onboarding_completed: user.onboarding_completed } });
  }

  async function cleanup() {
    await db.query("DELETE FROM email_verifications WHERE expires_at < NOW() - INTERVAL '1 day' OR used_at < NOW() - INTERVAL '1 day'");
    await db.query("DELETE FROM auth_sessions WHERE expires_at < NOW() - INTERVAL '7 days' OR revoked_at < NOW() - INTERVAL '7 days'");
  }

  return { checkRequestOrigin, cleanup, logout, me, requireSession, resolveSession, sendCode, verifyCode };
}
