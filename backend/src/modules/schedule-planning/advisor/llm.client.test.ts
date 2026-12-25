import { describe, expect, it } from 'vitest';
import { envSchema } from '../../../config/env.js';
import { FakeLlmClient } from './llm.client.js';

const request = {
  system: '',
  user: '',
  schema: undefined as never,
  timeoutMs: 10,
  maxOutputTokens: 100,
};

describe('LLM client configuration and fake client', () => {
  it('validates defaults and rejects invalid timeouts', () => {
    expect(
      envSchema.safeParse({ DATABASE_URL: 'postgres://localhost/db', LLM_PROVIDER: 'fake' })
        .success,
    ).toBe(true);
    expect(
      envSchema.safeParse({
        DATABASE_URL: 'postgres://localhost/db',
        LLM_PROVIDER: 'fake',
        LLM_TIMEOUT_MS: '0',
      }).success,
    ).toBe(false);
  });
  it('replays scripted malformed, valid, and garbage results', async () => {
    const client = new FakeLlmClient([{ malformed: true }, { valid: true }, 'garbage']);
    await expect(client.generateJson(request)).resolves.toMatchObject({
      data: { malformed: true },
    });
    await expect(client.generateJson(request)).resolves.toMatchObject({ data: { valid: true } });
    await expect(client.generateJson(request)).resolves.toMatchObject({ data: 'not-json' });
  });
  it('simulates timeout and provider failures', async () => {
    await expect(new FakeLlmClient(['timeout']).generateJson(request)).rejects.toThrow(/timed out/);
    await expect(
      new FakeLlmClient([new Error('provider failure')]).generateJson(request),
    ).rejects.toThrow(/provider failure/);
  });
});
