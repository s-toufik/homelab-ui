export interface OwnerSummary {
  readonly owner: string;
  readonly workflows: number;
  readonly runs: number;
  readonly activeRuns: number;
  readonly lastRunAt: string | null;
}
