const imageSignatures = [
  {
    mimeType: 'image/jpeg',
    extension: 'jpg',
    matches: (file: Buffer) =>
      file.length >= 3 && file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff,
  },
  {
    mimeType: 'image/png',
    extension: 'png',
    matches: (file: Buffer) =>
      file.length >= 8 &&
      file.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    mimeType: 'image/webp',
    extension: 'webp',
    matches: (file: Buffer) =>
      file.length >= 12 &&
      file.toString('ascii', 0, 4) === 'RIFF' &&
      file.toString('ascii', 8, 12) === 'WEBP',
  },
] as const;

export function getAvatarExtension(file: Buffer, declaredMimeType: string): string | null {
  const image = imageSignatures.find(
    ({ mimeType, matches }) => mimeType === declaredMimeType && matches(file),
  );
  return image?.extension ?? null;
}
