BEGIN;

ALTER TABLE users ADD COLUMN IF NOT EXISTS email_normalized TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

UPDATE users
SET email_normalized = LOWER(BTRIM(email)), updated_at = NOW()
WHERE email_normalized IS NULL;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM users GROUP BY email_normalized HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate normalized user emails found; resolve them before applying Auth V2';
  END IF;
END $$;

ALTER TABLE users ALTER COLUMN email_normalized SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_email_normalized_unique ON users (email_normalized);

ALTER TABLE onboarding ADD COLUMN IF NOT EXISTS current_step INTEGER NOT NULL DEFAULT 1;
ALTER TABLE onboarding ADD COLUMN IF NOT EXISTS test_type TEXT;
ALTER TABLE onboarding ADD COLUMN IF NOT EXISTS study_availability TEXT;
ALTER TABLE onboarding ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE onboarding ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

UPDATE onboarding SET completed_at = COALESCE(completed_at, submitted_at), current_step = 3
WHERE full_name IS NOT NULL
  AND current_band IS NOT NULL
  AND target_band IS NOT NULL
  AND main_skill IS NOT NULL
  AND ielts_reason IS NOT NULL;

UPDATE users u
SET onboarding_completed = TRUE,
    onboarding_completed_at = COALESCE(u.onboarding_completed_at, o.completed_at, o.submitted_at),
    email_verified = TRUE,
    updated_at = NOW()
FROM onboarding o
WHERE o.user_id = u.id AND o.completed_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS email_verifications (
  id BIGSERIAL PRIMARY KEY,
  email_normalized TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'login',
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  send_count INTEGER NOT NULL DEFAULT 1,
  last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS email_verifications_email_idx ON email_verifications (email_normalized, created_at DESC);
CREATE INDEX IF NOT EXISTS email_verifications_expiry_idx ON email_verifications (expires_at);
CREATE INDEX IF NOT EXISTS email_verifications_ip_idx ON email_verifications (ip_hash, created_at DESC);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_idx ON auth_sessions (user_id);
CREATE INDEX IF NOT EXISTS auth_sessions_expiry_idx ON auth_sessions (expires_at);

COMMIT;
