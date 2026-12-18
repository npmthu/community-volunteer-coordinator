import { describe, expect, it } from 'vitest';
import { getAvatarExtension } from './avatar-file.js';

describe('getAvatarExtension', () => {
  it('accepts supported image signatures when the declared MIME type matches', () => {
    expect(getAvatarExtension(Buffer.from([0xff, 0xd8, 0xff]), 'image/jpeg')).toBe('jpg');
    expect(
      getAvatarExtension(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        'image/png',
      ),
    ).toBe('png');
    expect(getAvatarExtension(Buffer.from('RIFF0000WEBP', 'ascii'), 'image/webp')).toBe('webp');
  });

  it('rejects mismatched and unsupported MIME types', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff]);
    expect(getAvatarExtension(jpeg, 'image/png')).toBeNull();
    expect(getAvatarExtension(jpeg, 'image/svg+xml')).toBeNull();
  });
});
