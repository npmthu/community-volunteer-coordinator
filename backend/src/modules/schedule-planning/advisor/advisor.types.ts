export type AdvisorAction = {
  type: 'CONFIRM' | 'CONFIRM_EXCEPTION' | 'WAITLIST' | 'DECLINE';
  volunteer: string;
  shift: string;
  basis?: string[];
  conditions?: string[];
};
export type AdvisorStrategy = {
  id: string;
  title: string;
  actions: AdvisorAction[];
  tradeoffs: string;
  risk: 'LOW' | 'MEDIUM' | 'HIGH';
};
export type AdvisorOutput = {
  strategies: AdvisorStrategy[];
  recommendedStrategyId: string | null;
  rationale: string;
  noSolution: boolean;
  needs: string | null;
};
export type Violation = { code: string; strategyId: string; detail: string };
