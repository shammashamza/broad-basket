import { HttpError } from './utils.js';

export function supabaseAuthConfig() {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const anonKey = String(process.env.SUPABASE_ANON_KEY || '');
  return url && anonKey ? { url, anonKey } : null;
}

export async function verifySupabaseGoogleUser(accessToken) {
  const config = supabaseAuthConfig();
  if (!config) throw new HttpError(503, 'Google sign-in is not set up yet.');
  let response;
  try {
    response = await fetch(`${config.url}/auth/v1/user`, {
      headers: { apikey: config.anonKey, Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    throw new HttpError(502, 'Could not reach the sign-in service. Please try again.');
  }
  if (!response.ok) throw new HttpError(401, 'Google sign-in could not be verified. Please try again.');
  const user = await response.json().catch(() => null);
  const providers = user?.app_metadata?.providers || [user?.app_metadata?.provider].filter(Boolean);
  const identityProviders = (user?.identities || []).map((identity) => identity.provider);
  if (!user?.email || (!providers.includes('google') && !identityProviders.includes('google'))) {
    throw new HttpError(401, 'Google sign-in could not be verified. Please try again.');
  }
  return user;
}
