// Mirrors the backend rules in
// backend/src/modules/userprofile/userprofile.validation.ts so the form can
// fail fast; the server remains authoritative. Phone is stricter on the
// client: separators people commonly type (spaces, hyphens, dots,
// parentheses) are stripped, and only digits with an optional leading +
// are accepted.
export function validateFullName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return 'Full name is required.';
  }
  if (trimmed.length > 100) {
    return 'Full name must not exceed 100 characters.';
  }
  return null;
}

export function normalizePhone(value: string): string {
  const stripped = value.replace(/[\s().-]/g, '');
  // Convert the Vietnam country code to the domestic format so stored
  // numbers always start with 0: +84901234567 -> 0901234567.
  return stripped.startsWith('+84') ? `0${stripped.slice(3)}` : stripped;
}

export function validatePhone(value: string): string | null {
  const normalized = normalizePhone(value);
  if (normalized.length === 0) {
    return null;
  }
  if (!/^\d+$/.test(normalized)) {
    return 'Phone number can only contain digits.';
  }
  if (!normalized.startsWith('0')) {
    return 'Phone number must start with 0.';
  }
  if (normalized.length > 20) {
    return 'Phone number must not exceed 20 characters.';
  }
  return null;
}
