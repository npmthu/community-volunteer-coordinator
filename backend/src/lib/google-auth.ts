import { env } from '../config/env.js';
import { unauthenticated } from './errors.js';

export interface VerifiedGoogleProfile {
  email: string;
  fullName: string;
  googleSub: string;
}

interface GoogleTokenInfoResponse {
  aud?: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
  sub?: string;
  iss?: string;
  exp?: string;
}

const VALID_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);

export async function verifyGoogleIdToken(idToken: string): Promise<VerifiedGoogleProfile> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw unauthenticated('Google SSO is not configured on the server.');
  }

  const trimmedToken = idToken.trim();
  if (!trimmedToken) {
    throw unauthenticated('Google ID token is required.');
  }

  let payload: GoogleTokenInfoResponse;
  try {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(trimmedToken)}`,
    );

    if (!response.ok) {
      throw unauthenticated('Invalid or expired Google ID token.');
    }

    payload = (await response.json()) as GoogleTokenInfoResponse;
  } catch (err) {
    if (err instanceof Error && err.message === 'Invalid or expired Google ID token.') {
      throw err;
    }
    throw unauthenticated('Invalid or expired Google ID token.');
  }

  const expectedClientId = env.GOOGLE_CLIENT_ID.trim();
  const isAudienceValid = payload.aud === expectedClientId;
  const isIssuerValid = Boolean(payload.iss && VALID_ISSUERS.has(payload.iss));
  const isNotExpired = !payload.exp || Number(payload.exp) * 1000 > Date.now();

  if (!isAudienceValid || !isIssuerValid || !isNotExpired) {
    throw unauthenticated('Invalid or expired Google ID token.');
  }

  const email = payload.email?.trim().toLowerCase();
  const isEmailVerified = payload.email_verified === true || payload.email_verified === 'true';

  if (!email || !isEmailVerified || !payload.sub) {
    throw unauthenticated('Google account email is not verified.');
  }

  const fallbackName = email.split('@')[0] || 'Volunteer';
  const fullName = payload.name?.trim().slice(0, 100) || fallbackName.slice(0, 100);

  return {
    email,
    fullName,
    googleSub: payload.sub,
  };
}
