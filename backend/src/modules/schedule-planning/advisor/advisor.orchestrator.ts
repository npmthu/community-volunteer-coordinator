import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { PlanChange, PlanInput, PlanIssue } from '../planning.types.js';
import { advisorOutputSchema } from './advisor.schema.js';
import { mapAdvisorInput, pseudonymize } from './advisor.evidence.js';
import { verifyStrategy } from './advisor.verify.js';
import { computeStrategyMetrics, finalRisk } from './advisor.metrics.js';
import type { IssueCluster } from './advisor.clusters.js';
import type { AdvisorOutput, AdvisorStrategy } from './advisor.types.js';
import type { ExceptionSettings } from './advisor.nominate.js';
import type { LlmClient } from './llm.client.js';

const prompt = readFileSync(new URL('./prompts/advisor.v1.md', import.meta.url), 'utf8');
type Status = 'OK' | 'NO_VALID_STRATEGY' | 'UNAVAILABLE';
export interface AdvisorResult {
  status: Status;
  strategies: Array<
    AdvisorStrategy & { metrics: ReturnType<typeof computeStrategyMetrics>; recommended: boolean }
  >;
  rationale: string | null;
  noSolution: boolean;
  needs: string | null;
  usage: {
    inputTokens: number;
    outputTokens: number;
    latencyMs: number;
    calls: number;
    repairs: number;
  };
}
const cache = new Map<string, { expires: number; result: AdvisorResult }>();

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object')
    return `{${Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
      .join(',')}}`;
  return JSON.stringify(value);
}
export const hashAdvisorSettings = (settings: unknown) =>
  createHash('sha256').update(canonical(settings)).digest('hex');

export async function runAdvisor(args: {
  client: LlmClient;
  input: PlanInput;
  issues: PlanIssue[];
  baseChanges: PlanChange[];
  cluster: IssueCluster;
  settings: ExceptionSettings & { priority?: string; note?: string | null };
  eventId: number;
  coordinatorId: number;
  basedOn: string;
  timeoutMs: number;
  maxOutputTokens: number;
}): Promise<AdvisorResult> {
  const settingsHash = hashAdvisorSettings(args.settings);
  const key = `${args.eventId}:${args.coordinatorId}:${args.basedOn}:${settingsHash}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.result;
  if (cached) cache.delete(key);
  const usage = { inputTokens: 0, outputTokens: 0, latencyMs: 0, calls: 0, repairs: 0 };
  if (!args.issues.length)
    return {
      status: 'NO_VALID_STRATEGY',
      strategies: [],
      rationale: null,
      noSolution: false,
      needs: null,
      usage,
    };
  const safeInput = mapAdvisorInput(args.input, args.issues, args.settings.note ?? null);
  const mapping = pseudonymize(args.input).mapping;
  const user = JSON.stringify({ ...safeInput, cluster: args.cluster });
  const invoke = async (repair?: unknown) => {
    usage.calls += 1;
    if (repair) usage.repairs += 1;
    const response = await args.client.generateJson({
      system: `${prompt}\nPriority: ${args.settings.priority ?? 'COVERAGE'}.`,
      user: repair
        ? `${user}\nRepair these violations without changing other valid actions: ${JSON.stringify(repair)}`
        : user,
      schema: advisorOutputSchema,
      timeoutMs: args.timeoutMs,
      maxOutputTokens: args.maxOutputTokens,
    });
    usage.inputTokens += response.usage.inputTokens;
    usage.outputTokens += response.usage.outputTokens;
    usage.latencyMs += response.usage.latencyMs;
    return advisorOutputSchema.parse(response.data);
  };
  const verify = (output: AdvisorOutput) =>
    output.strategies.map((strategy) => ({
      strategy,
      result: verifyStrategy(
        args.input,
        args.baseChanges,
        args.cluster,
        args.settings,
        strategy,
        mapping,
        output,
      ),
    }));
  try {
    let output = await invoke();
    let checked = verify(output);
    if (checked.some((item) => !item.result.ok)) {
      output = await invoke(
        checked.filter((item) => !item.result.ok).flatMap((item) => item.result.violations),
      );
      checked = verify(output);
    }
    const valid = checked.filter((item) => item.result.ok);
    const recommended =
      valid.find((item) => item.strategy.id === output.recommendedStrategyId)?.strategy.id ?? null;
    const strategies = valid.map(({ strategy }) => {
      const metrics = computeStrategyMetrics(args.input, args.cluster.shiftIds, strategy);
      return {
        ...strategy,
        risk: finalRisk(strategy.risk, metrics.exceptions),
        metrics,
        recommended: strategy.id === recommended,
      };
    });
    const result: AdvisorResult = {
      status: strategies.length ? 'OK' : 'NO_VALID_STRATEGY',
      strategies,
      rationale: output.rationale,
      noSolution: output.noSolution,
      needs: output.needs,
      usage,
    };
    if (result.status === 'OK') {
      cache.set(key, { expires: Date.now() + 15 * 60 * 1000, result });
      while (cache.size > 50) cache.delete(cache.keys().next().value!);
    }
    return result;
  } catch {
    return {
      status: 'UNAVAILABLE',
      strategies: [],
      rationale: null,
      noSolution: false,
      needs: null,
      usage,
    };
  }
}
