import { describe, expect, it } from 'vitest';
import {
  normalizePhone,
  validateFullName,
  validatePhone,
} from './profileValidation';

describe('validateFullName', () => {
  it('rejects empty and whitespace-only names', () => {
    expect(validateFullName('')).not.toBeNull();
    expect(validateFullName('   ')).not.toBeNull();
  });

  it('rejects names longer than 100 characters after trimming', () => {
    expect(validateFullName('a'.repeat(101))).not.toBeNull();
    expect(validateFullName(`  ${'a'.repeat(100)}  `)).toBeNull();
  });

  it('accepts a normal name', () => {
    expect(validateFullName('Nguyen Van A')).toBeNull();
  });
});

describe('validatePhone', () => {
  it('accepts an empty phone', () => {
    expect(validatePhone('')).toBeNull();
    expect(validatePhone('   ')).toBeNull();
  });

  it('rejects phones longer than 20 characters after trimming', () => {
    expect(validatePhone('0'.repeat(21))).not.toBeNull();
    expect(validatePhone(`  ${'0'.repeat(20)}  `)).toBeNull();
  });

  it('strips spaces, hyphens, dots and parentheses', () => {
    expect(normalizePhone('0901 234-567')).toBe('0901234567');
    expect(normalizePhone('0901.234.567')).toBe('0901234567');
    expect(normalizePhone('(090) 123-4567')).toBe('0901234567');
    expect(validatePhone('0901 234-567')).toBeNull();
  });

  it('rejects letters and other characters', () => {
    expect(validatePhone('0901abc567')).not.toBeNull();
    expect(validatePhone('phone: 0901234567')).not.toBeNull();
    expect(validatePhone('0901#234')).not.toBeNull();
  });

  it('converts +84 to the domestic 0 prefix before validating', () => {
    expect(normalizePhone('+84 901-234-567')).toBe('0901234567');
    expect(validatePhone('+84 901-234-567')).toBeNull();
    expect(validatePhone('84+901234567')).not.toBeNull();
  });

  it('requires the number to start with 0', () => {
    expect(validatePhone('901234567')).not.toBeNull();
    expect(validatePhone('123456789')).not.toBeNull();
    expect(validatePhone('+1 202-555-0100')).not.toBeNull();
    expect(validatePhone('0901234567')).toBeNull();
  });
});