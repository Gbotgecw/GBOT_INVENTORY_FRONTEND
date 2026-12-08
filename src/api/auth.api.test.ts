import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authApi } from './auth.api';
import { isAdminAccessToken } from '../utils/auth-session';
import { setAccessToken, setRefreshToken } from './client';

function tokenWithClaims(claims: Record<string, unknown>): string {
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `header.${payload}.signature`;
}

test('login saves the Supabase session and identifies admins from app_metadata', async () => {
  const originalFetch = globalThis.fetch;
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {} });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  });

  const adminToken = tokenWithClaims({ app_metadata: { role: 'admin' } });
  globalThis.fetch = async () => new Response(JSON.stringify({
    success: true,
    data: {
      user: { id: 'admin-1', name: 'Lab Admin' },
      session: { accessToken: adminToken, refreshToken: 'admin-refresh', expiresIn: 3600 },
    },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  try {
    const result = await authApi.login({ email: 'admin@example.test', password: 'correct-pass' });
    assert.equal(result.session.accessToken, adminToken);
    assert.equal(storage.get('gbot_access_token'), adminToken);
    assert.equal(storage.get('gbot_refresh_token'), 'admin-refresh');
    assert.equal(isAdminAccessToken(result.session.accessToken), true);
  } finally {
    globalThis.fetch = originalFetch;
    setAccessToken(null);
    setRefreshToken(null);
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('password reset forwards both recovery tokens and the new password to the backend', async () => {
  const originalFetch = globalThis.fetch;
  let requestBody: unknown;
  let requestUrl = '';
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    requestBody = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ success: true, data: { message: 'Password reset successfully.' } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    await authApi.resetPassword({
      accessToken: 'recovery-access',
      refreshToken: 'recovery-refresh',
      newPassword: 'new-secure-password',
    });
    assert.match(requestUrl, /\/auth\/reset-password$/);
    assert.deepEqual(requestBody, {
      accessToken: 'recovery-access',
      refreshToken: 'recovery-refresh',
      newPassword: 'new-secure-password',
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
