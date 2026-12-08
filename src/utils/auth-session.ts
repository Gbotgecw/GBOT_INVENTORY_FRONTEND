/** Trust only the server-controlled app_metadata claim in the access token. */
export function isAdminAccessToken(token: string | null): boolean {
  if (!token) return false;

  try {
    const payload = token.split('.')[1];
    if (!payload) return false;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((character) => `%${('00' + character.charCodeAt(0).toString(16)).slice(-2)}`)
        .join('')
    );
    const claims = JSON.parse(jsonPayload) as { app_metadata?: { role?: string } };
    return claims.app_metadata?.role === 'admin';
  } catch {
    return false;
  }
}
