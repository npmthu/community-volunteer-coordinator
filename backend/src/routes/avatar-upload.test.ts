import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { createServer, type Server } from 'node:http';
import express from 'express';
import jwt from 'jsonwebtoken';
import { afterEach, describe, expect, it } from 'vitest';
import { createAvatarUploadHandler } from './avatar-upload.js';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

describe('avatar upload endpoint', () => {
  let server: Server | undefined;
  let storageDir: string | undefined;

  afterEach(async () => {
    if (server?.listening) {
      server.close();
      await once(server, 'close');
    }
    if (storageDir) await rm(storageDir, { recursive: true, force: true });
    server = undefined;
    storageDir = undefined;
  });

  async function startEndpoint() {
    const storagePath = await mkdtemp(join(tmpdir(), 'avatar-upload-'));
    storageDir = storagePath;
    const updates: Array<{ userId: number; avatarUrl: string }> = [];
    const app = express();
    app.post(
      '/upload',
      createAvatarUploadHandler({
        storageDir: storagePath,
        publicApiUrl: 'https://api.example.test',
        updateUserAvatar: async (userId, avatarUrl) => {
          updates.push({ userId, avatarUrl });
        },
      }),
    );
    app.use(
      (
        _error: Error,
        _request: express.Request,
        response: express.Response,
        _next: express.NextFunction,
      ) => {
        response.status(500).json({ error: 'Upload failed.' });
      },
    );
    server = createServer(app).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Test server did not start.');
    return {
      endpoint: `http://127.0.0.1:${address.port}/upload`,
      storagePath,
      updates,
    };
  }

  function authHeader() {
    const token = jwt.sign(
      { userId: 42, role: 'COORDINATOR', email: 'user@example.test' },
      JWT_SECRET,
    );
    return { Authorization: `Bearer ${token}` };
  }

  it('stores the image under a generated name and updates only the authenticated user', async () => {
    const { endpoint, storagePath, updates } = await startEndpoint();
    const form = new FormData();
    form.append('file', new Blob([PNG_SIGNATURE], { type: 'image/png' }), '../../client-name.png');

    const response = await fetch(endpoint, { method: 'POST', headers: authHeader(), body: form });
    const body = (await response.json()) as { avatarUrl: string };
    const storedFile = join(storagePath, basename(new URL(body.avatarUrl).pathname));

    expect(response.status).toBe(201);
    expect(body.avatarUrl).toMatch(/^https:\/\/api\.example\.test\/uploads\/[a-f0-9-]+\.png$/);
    expect(await readFile(storedFile)).toEqual(PNG_SIGNATURE);
    expect(updates).toEqual([{ userId: 42, avatarUrl: body.avatarUrl }]);
  });

  it('rejects unauthenticated uploads', async () => {
    const { endpoint, updates } = await startEndpoint();
    const form = new FormData();
    form.append('file', new Blob([PNG_SIGNATURE], { type: 'image/png' }), 'photo.png');

    const response = await fetch(endpoint, { method: 'POST', body: form });

    expect(response.status).toBe(401);
    expect(updates).toHaveLength(0);
  });

  it('rejects a MIME type that does not match the file signature', async () => {
    const { endpoint, updates } = await startEndpoint();
    const form = new FormData();
    form.append('file', new Blob([PNG_SIGNATURE], { type: 'image/jpeg' }), 'photo.jpg');

    const response = await fetch(endpoint, { method: 'POST', headers: authHeader(), body: form });

    expect(response.status).toBe(415);
    expect(updates).toHaveLength(0);
  });

  it('rejects images larger than five megabytes', async () => {
    const { endpoint, updates } = await startEndpoint();
    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'image/png' }),
      'large.png',
    );

    const response = await fetch(endpoint, { method: 'POST', headers: authHeader(), body: form });

    expect(response.status).toBe(413);
    expect(updates).toHaveLength(0);
  });
});
