export interface TourTiming {
  readonly start: number;
  readonly show: number;
  readonly rest: number;
}

export const TOUR_TIMING: TourTiming = { start: 9000, show: 7000, rest: 2600 };

export function tourScope(
  idleMs: number,
  scopeIds: readonly string[],
  timing: TourTiming = TOUR_TIMING,
): string | null {
  if (idleMs < timing.start || scopeIds.length === 0) return null;
  const elapsed = idleMs - timing.start;
  const period = timing.show + timing.rest;
  const round = Math.floor(elapsed / period);
  return elapsed - round * period < timing.show ? scopeIds[round % scopeIds.length] : null;
}
