import { describe, expect, it } from 'vitest';
import { phoneNumberSchema } from './profile.validation';

describe('phone number validation', () => {
  it('accepts empty, Vietnamese, and international numbers without formatting changes', () => {
    for (const phone of [
      '',
      '1234567',
      '123456789012345',
      '0912 345 678',
      '+1 (415) 555-2671',
      '+44-20-1234-5678',
    ]) {
      expect(phoneNumberSchema.parse(phone)).toBe(phone);
    }
  });

  it('requires 7–15 digits and only supported separators', () => {
    for (const phone of ['123456', '1234567890123456', '++1234567', '123-456-AB']) {
      expect(phoneNumberSchema.safeParse(phone).success).toBe(false);
    }
  });
});
