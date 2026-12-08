import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isAdminAccessToken } from './auth-session';

function tokenWithClaims(claims: Record<string, unknown>): string {
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `header.${payload}.signature`;
}

test('admin status comes only from the server-controlled app_metadata role', () => {
  assert.equal(isAdminAccessToken(tokenWithClaims({ app_metadata: { role: 'admin' } })), true);
  assert.equal(isAdminAccessToken(tokenWithClaims({ app_metadata: { role: 'member' } })), false);
  assert.equal(isAdminAccessToken(tokenWithClaims({ user_metadata: { role: 'admin' } })), false);
});

test('malformed or missing access tokens never receive admin status', () => {
  assert.equal(isAdminAccessToken('not-a-jwt'), false);
  assert.equal(isAdminAccessToken(null), false);
});
