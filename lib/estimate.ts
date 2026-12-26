export const ALERT_AT = 3;
export const SAMPLE_SIZE = 10;

/** Average service time in minutes over the last 10 served visitors, or the counter's default. */
export function averageMinutes(serviceSeconds: number[], defaultMinutes: number): number {
  const sample = serviceSeconds.filter((s) => Number.isFinite(s) && s >= 0).slice(0, SAMPLE_SIZE);
  if (sample.length === 0) return defaultMinutes;
  return sample.reduce((sum, s) => sum + s, 0) / sample.length / 60;
}

/** Brief's formula: people ahead x average service time. An estimate, never a promise. */
export function waitMinutes(peopleAhead: number, averageServiceMinutes: number): number {
  if (peopleAhead <= 0) return 0;
  return Math.max(1, Math.round(peopleAhead * averageServiceMinutes));
}

export interface PastWait { quoted: number; low: number; high: number; actual: number; }

/**
 * An honest range around the estimate. With 8 or more past waits here, it stretches the estimate by how far
 * real waits ran from what people were first told, leaving out the extreme tenth at each end. Before that, a fixed guess.
 */
export function waitRange(estimate: number, past: PastWait[]) {
  if (estimate <= 0) return { low: 0, high: 0 };
  const ratios = past.filter((p) => p.quoted > 0).map((p) => p.actual / p.quoted).sort((a, b) => a - b);
  const at = (q: number) => Math.min(3, Math.max(0.4, ratios[Math.round(q * (ratios.length - 1))]));
  const [lo, hi] = ratios.length >= 8 ? [at(0.1), at(0.9)] : [0.75, 1.4];
  return { low: Math.max(1, Math.min(estimate, Math.floor(estimate * lo))), high: Math.max(estimate + 1, Math.ceil(estimate * hi)) };
}

/** How many of the last 10 waits fell inside the range people were first given. Null until there are 5. */
export function rangeScore(past: PastWait[]) {
  const last = past.slice(0, 10);
  return last.length < 5 ? null : { right: last.filter((p) => p.actual >= p.low - 1 && p.actual <= p.high + 1).length, of: last.length };
}

/** Will this visitor be reached before closing? Only a sure answer when the whole range agrees. */
export const beforeClosing = (low: number, high: number, minutesLeft: number) =>
  high <= minutesLeft ? "likely" as const : low > minutesLeft ? "unlikely" as const : "unsure" as const;

export const shouldAlert = (peopleAhead: number) => peopleAhead <= ALERT_AT;

/** "Start walking back" when the wait is about to drop to the time the visitor needs to return. */
export const GO_BUFFER = 2;
export const shouldGo = (wait: number, travelMinutes: number) => travelMinutes > 0 && wait <= travelMinutes + GO_BUFFER;

export const tokenLabel = (prefix: string, number: number) => `${prefix}-${String(number).padStart(2, "0")}`;
