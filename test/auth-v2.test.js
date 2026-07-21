import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authV2Enabled,
  clearSessionCookie,
  generateOtp,
  hashSecret,
  matchesProtectedPath,
  normalizeEmail,
  parseCookies,
  PROTECTED_API_PATHS,
  PROTECTED_PAGE_PATHS,
  safeRedirect,
  secretsMatch,
  sessionCookie,
} from '../lib/auth-v2.js';

test('normalizes and validates email addresses', () => {
  assert.equal(normalizeEmail('  Student@Example.COM '), 'student@example.com');
  assert.equal(normalizeEmail('not-an-email'), null);
  assert.equal(normalizeEmail('a'.repeat(65) + '@example.com'), null);
});

test('OTP is always six numeric digits', () => {
  for (let i = 0; i < 100; i += 1) assert.match(generateOtp(), /^\d{6}$/);
});

test('secret hashes compare safely', () => {
  const hash = hashSecret('123456', 'test-pepper');
  assert.equal(secretsMatch('123456', hash, 'test-pepper'), true);
  assert.equal(secretsMatch('654321', hash, 'test-pepper'), false);
});

test('redirects are same-origin paths only', () => {
  assert.equal(safeRedirect('/mock-tests/index.html?mode=full'), '/mock-tests/index.html?mode=full');
  assert.equal(safeRedirect('https://evil.example'), '/writing-clinic/corrector.html');
  assert.equal(safeRedirect('//evil.example'), '/writing-clinic/corrector.html');
  assert.equal(safeRedirect('/login.html'), '/writing-clinic/corrector.html');
});

test('cookies are HttpOnly and cleared safely', () => {
  const cookie = sessionCookie('secret', { secure: true, maxAgeSeconds: 60 });
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Lax/);
  assert.equal(parseCookies('a=1; ielts_session_v2=secret').ielts_session_v2, 'secret');
  assert.match(clearSessionCookie({ secure: true }), /Max-Age=0/);
});

test('feature flag is opt-in only', () => {
  assert.equal(authV2Enabled({}), false);
  assert.equal(authV2Enabled({ AUTH_V2_ENABLED: 'false' }), false);
  assert.equal(authV2Enabled({ AUTH_V2_ENABLED: 'true' }), true);
});

test('private page and API boundaries are explicit', () => {
  assert.equal(matchesProtectedPath('/mock-tests/index.html', PROTECTED_PAGE_PATHS), true);
  assert.equal(matchesProtectedPath('/writing-clinic/chat.html', PROTECTED_PAGE_PATHS), true);
  assert.equal(matchesProtectedPath('/pricing.html', PROTECTED_PAGE_PATHS), false);
  assert.equal(matchesProtectedPath('/api/mock/grade', PROTECTED_API_PATHS), true);
  assert.equal(matchesProtectedPath('/api/book-session', PROTECTED_API_PATHS), false);
});
