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

export const shouldAlert = (peopleAhead: number) => peopleAhead <= ALERT_AT;

/** "Start walking back" when the wait is about to drop to the time the visitor needs to return. */
export const GO_BUFFER = 2;
export const shouldGo = (wait: number, travelMinutes: number) => travelMinutes > 0 && wait <= travelMinutes + GO_BUFFER;

export const tokenLabel = (prefix: string, number: number) => `${prefix}-${String(number).padStart(2, "0")}`;
