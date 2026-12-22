const QR_TOKEN_LENGTH = 64;

export function isValidQRToken(token: string | null): token is string {
  return token !== null && token.length === QR_TOKEN_LENGTH && !/[^0-9a-f]/.test(token);
}

export function extractQRToken(searchParams: URLSearchParams): string | null {
  const tokens = searchParams.getAll('token');

  if (tokens.length !== 1) {
    return null;
  }

  const token = tokens[0];

  return isValidQRToken(token) ? token : null;
}
