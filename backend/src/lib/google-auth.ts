import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { unauthenticated } from './errors.js';

export interface VerifiedGoogleProfile {
  email: string;
  fullName: string;
  googleSub: string;
}

const oauthClient = new OAuth2Client();

export async function verifyGoogleIdToken(idToken: string): Promise<VerifiedGoogleProfile> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw unauthenticated('Google SSO is not configured on the server.');
  }

  const trimmedToken = idToken.trim();
  if (!trimmedToken) {
    throw unauthenticated('Google ID token is required.');
  }

  let ticket;
  try {
    ticket = await oauthClient.verifyIdToken({
      idToken: trimmedToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
  } catch {
    throw unauthenticated('Invalid or expired Google ID token.');
  }

  const payload = ticket.getPayload();
  const email = payload?.email?.trim().toLowerCase();

  if (!payload || !email || !payload.email_verified) {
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
