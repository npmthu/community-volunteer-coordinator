import { randomUUID } from 'node:crypto';
import { mkdir, open, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { RequestHandler } from 'express';
import multer from 'multer';
import { getAvatarExtension } from '../lib/avatar-file.js';
import { getUserFromToken } from '../middleware/auth.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const parseAvatar = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 0, parts: 1 },
}).single('file');

interface AvatarUploadOptions {
  storageDir: string;
  publicApiUrl: string;
  updateUserAvatar: (userId: number, avatarUrl: string) => Promise<void>;
}

export function createAvatarUploadHandler({
  storageDir,
  publicApiUrl,
  updateUserAvatar,
}: AvatarUploadOptions): RequestHandler {
  return (request, response, next) => {
    const currentUser = getUserFromToken(request);
    if (!currentUser) {
      response.status(401).json({ error: 'Authentication required.' });
      return;
    }

    parseAvatar(request, response, (parseError) => {
      if (parseError instanceof multer.MulterError) {
        const status = parseError.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        response
          .status(status)
          .json({ error: status === 413 ? 'Image must be 5 MB or smaller.' : 'Invalid upload.' });
        return;
      }
      if (parseError) {
        next(parseError);
        return;
      }
      if (!request.file) {
        response.status(400).json({ error: 'Choose an image to upload.' });
        return;
      }

      const file = request.file;
      const extension = getAvatarExtension(file.buffer, file.mimetype);
      if (!extension) {
        response.status(415).json({ error: 'Upload a valid JPEG, PNG, or WebP image.' });
        return;
      }

      const filename = `${randomUUID()}.${extension}`;
      const filePath = join(storageDir, filename);
      const avatarUrl = new URL(`/uploads/${filename}`, publicApiUrl).toString();

      void (async () => {
        let fileMayExist = false;
        try {
          await mkdir(storageDir, { recursive: true });
          const output = await open(filePath, 'wx');
          fileMayExist = true;
          try {
            await output.writeFile(file.buffer);
          } finally {
            await output.close();
          }
          await updateUserAvatar(currentUser.userId, avatarUrl);
          response.status(201).json({ avatarUrl });
        } catch (error) {
          if (fileMayExist) {
            try {
              await rm(filePath, { force: true });
            } catch (cleanupError) {
              next(new AggregateError([error, cleanupError], 'Avatar upload and cleanup failed.'));
              return;
            }
          }
          next(error);
        }
      })();
    });
  };
}
