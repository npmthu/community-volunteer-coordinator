import { z } from 'zod';

export const phoneNumberSchema = z
  .string()
  .max(20, 'Phone number must be 20 characters or fewer.')
  .refine((phone) => {
    if (!phone) return true;
    if (!/^\+?[\d\s()-]+$/.test(phone)) return false;
    const digits = phone.replace(/\D/g, '').length;
    return digits >= 7 && digits <= 15;
  }, 'Enter a valid phone number with 7–15 digits.');
