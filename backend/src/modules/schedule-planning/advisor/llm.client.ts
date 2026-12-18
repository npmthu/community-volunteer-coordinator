import type { ZodType } from 'zod';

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
  return new FakeLlmClient([
    {
      strategies: [],
      recommendedStrategyId: null,
      rationale: 'Demo advice fixture.',
      noSolution: true,
      needs: 'Add eligible applicants.',
    },
  ]);
}
