import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs/promises';

test('Auth V2 remains disabled in the example environment', async () => {
  const env = await fs.readFile(new URL('../.env.example', import.meta.url), 'utf8');
  assert.match(env, /^AUTH_V2_ENABLED=false$/m);
  assert.doesNotMatch(env, /^AUTH_V2_ENABLED=true$/m);
});

test('migration stores hashes and preserves existing billing tables', async () => {
  const sql = await fs.readFile(new URL('../migrations/001_secure_auth_v2.sql', import.meta.url), 'utf8');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS email_verifications/);
  assert.match(sql, /code_hash TEXT NOT NULL/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS auth_sessions/);
  assert.match(sql, /token_hash TEXT UNIQUE NOT NULL/);
  assert.doesNotMatch(sql, /DROP TABLE|TRUNCATE|DELETE FROM users|DELETE FROM onboarding|DELETE FROM subscriptions|DELETE FROM credits/i);
});

test('legacy unauthenticated token issuer is disabled while V2 is active', async () => {
  const server = await fs.readFile(new URL('../server.js', import.meta.url), 'utf8');
  assert.match(server, /app\.post\('\/api\/auth\/login'[\s\S]{0,160}if \(AUTH_V2\) return res\.status\(410\)/);
  assert.match(server, /app\.post\('\/api\/auth\/send-verification'[\s\S]{0,160}if \(AUTH_V2\) return res\.status\(410\)/);
});

test('sensitive auth values are not written to localStorage in the V2 success branch', async () => {
  const login = await fs.readFile(new URL('../login.html', import.meta.url), 'utf8');
  const branch = login.slice(login.indexOf('if (authV2Active) {'), login.indexOf('// Determine name:'));
  assert.doesNotMatch(branch, /localStorage\.setItem/);
  assert.match(branch, /localStorage\.removeItem\('ielts_auth_token'\)/);
});
