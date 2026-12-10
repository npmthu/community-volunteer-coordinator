function resolveApiOrigin(): string {
  const configured =
    import.meta.env.VITE_UPLOAD_URL ?? import.meta.env.VITE_GRAPHQL_URL ?? 'http://localhost:3000';
  try {
    return new URL(configured).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

const API_ORIGIN = resolveApiOrigin();

/** Resolve a stored avatar path or full URL into a displayable image URL. */
export function getAvatarUrl(avatarUrl?: string | null): string | null {
  if (!avatarUrl) return null;
  const trimmed = avatarUrl.trim();
  if (!trimmed) return null;
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed;
  return `${API_ORIGIN}/${trimmed.replace(/^\//, '')}`;
}
