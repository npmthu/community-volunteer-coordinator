import type { ZodType } from 'zod';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { readFileSync } from 'node:fs';

export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
}
export interface GenerateJsonRequest {
  system: string;
  user: string;
  schema: ZodType;
  timeoutMs: number;
  maxOutputTokens: number;
}
export interface LlmClient {
  generateJson(request: GenerateJsonRequest): Promise<{ data: unknown; usage: LlmUsage }>;
}

export class FakeLlmClient implements LlmClient {
  private callIndex = 0;
  constructor(private readonly script: Array<unknown | Error | 'timeout' | 'garbage'>) {}
  async generateJson(request: GenerateJsonRequest) {
    const response = this.script[Math.min(this.callIndex++, Math.max(0, this.script.length - 1))];
    const started = Date.now();
    if (response === 'timeout') {
      await new Promise((resolve) => setTimeout(resolve, request.timeoutMs + 1));
      throw new Error('LLM request timed out.');
    }
    if (response instanceof Error) throw response;
    return {
      data: response === 'garbage' ? 'not-json' : response,
      usage: {
        inputTokens: Math.ceil((request.system.length + request.user.length) / 4),
        outputTokens: 0,
        latencyMs: Date.now() - started,
      },
    };
  }
}

export function createDemoCacheClient(): LlmClient {
  const fixture = JSON.parse(
    readFileSync(new URL('./__fixtures__/demo-advice.json', import.meta.url), 'utf8'),
  ) as unknown;
  return new FakeLlmClient([fixture]);
}

export class GeminiLlmClient implements LlmClient {
  private readonly client: GoogleGenAI;
  constructor(
    apiKey: string,
    private readonly model: string,
  ) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateJson(request: GenerateJsonRequest) {
    const started = Date.now();
    const response = await this.client.models.generateContent({
      model: this.model,
      contents: request.user,
      config: {
        systemInstruction: request.system,
        responseMimeType: 'application/json',
        responseJsonSchema: z.toJSONSchema(request.schema),
        maxOutputTokens: request.maxOutputTokens,
        abortSignal: AbortSignal.timeout(request.timeoutMs),
      },
    });
    if (!response.text) throw new Error('Gemini returned an empty response.');
    return {
      data: JSON.parse(response.text) as unknown,
      usage: {
        inputTokens: response.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: response.usageMetadata?.candidatesTokenCount ?? 0,
        latencyMs: Date.now() - started,
      },
    };
  }
}

export function createLlmClient(config: {
  provider: string;
  model: string;
  apiKey?: string;
}): LlmClient | null {
  if (config.provider === 'fake') return new FakeLlmClient([]);
  if (config.provider === 'gemini') {
    if (!config.apiKey) return null;
    return new GeminiLlmClient(config.apiKey, config.model);
  }
  throw new Error(`Unsupported LLM_PROVIDER: ${config.provider}`);
}

export function createAdvisorLlmClient(config: {
  mode: string;
  provider: string;
  model: string;
  apiKey?: string;
}): LlmClient | null {
  return config.mode === 'DEMO_CACHE' ? createDemoCacheClient() : createLlmClient(config);
}
