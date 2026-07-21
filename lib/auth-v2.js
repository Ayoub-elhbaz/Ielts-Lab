import crypto from 'crypto';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase().normalize('NFKC');
  if (!normalized || normalized.length > 254 || !EMAIL_RE.test(normalized)) return null;
  const [local, domain] = normalized.split('@');
  if (!local || local.length > 64 || !domain || domain.startsWith('.') || domain.endsWith('.')) return null;
  return normalized;
}

export function safeRedirect(value, fallback = '/writing-clinic/corrector.html') {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return fallback;
  try {
    const parsed = new URL(value, 'https://ieltslab.invalid');
    if (parsed.origin !== 'https://ieltslab.invalid') return fallback;
    if (parsed.pathname === '/login.html' || parsed.pathname === '/onboarding.html') return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function generateOtp() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function hashSecret(value, pepper) {
  return crypto.createHmac('sha256', pepper).update(String(value)).digest('hex');
}

export function secretsMatch(value, expectedHash, pepper) {
  if (!expectedHash || typeof expectedHash !== 'string') return false;
  const actual = Buffer.from(hashSecret(value, pepper), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export function createSessionToken() {
  return crypto.randomBytes(32).toString('base64url');
}

export function parseCookies(header = '') {
  return header.split(';').reduce((cookies, pair) => {
    const index = pair.indexOf('=');
    if (index < 0) return cookies;
    const key = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (!key) return cookies;
    try { cookies[key] = decodeURIComponent(value); } catch { cookies[key] = value; }
    return cookies;
  }, {});
}

export function sessionCookie(token, { secure = false, maxAgeSeconds = 2592000 } = {}) {
  return [
    `ielts_session_v2=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    secure ? 'Secure' : '',
    `Max-Age=${maxAgeSeconds}`,
  ].filter(Boolean).join('; ');
}

export function clearSessionCookie({ secure = false } = {}) {
  return [
    'ielts_session_v2=',
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    secure ? 'Secure' : '',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ].filter(Boolean).join('; ');
}

export function authV2Enabled(env = process.env) {
  return env.AUTH_V2_ENABLED === 'true';
}

export const PROTECTED_PAGE_PATHS = [
  '/onboarding.html',
  '/billing-success.html',
  '/corrector.html',
  '/writing-clinic/',
  '/reading-analyzer/',
  '/mock-tests/',
];

export const PROTECTED_API_PATHS = [
  '/api/onboarding',
  '/api/billing/plan',
  '/api/billing/checkout',
  '/api/correct-essay',
  '/api/correct-essay-v2',
  '/api/ielts-expert',
  '/api/mock/generate-question',
  '/api/mock/grade',
  '/api/send-report',
  '/api/vocab/upgrade',
  '/api/vocab/practice-check',
  '/api/reading/analyze',
];

export function matchesProtectedPath(pathname, rules) {
  return rules.some(rule => rule.endsWith('/') ? pathname.startsWith(rule) : pathname === rule || pathname.startsWith(`${rule}/`));
}
