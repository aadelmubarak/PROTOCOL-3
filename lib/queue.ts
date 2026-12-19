import { createHash, randomBytes } from "node:crypto";
import type { Db } from "./db";
import { averageMinutes, shouldAlert, tokenLabel, waitMinutes, SAMPLE_SIZE } from "./estimate";

export type Action = "call_next" | "serve" | "skip" | "recall" | "priority" | "leave";
export type Status = "waiting" | "called" | "served" | "skipped" | "left";

export interface Counter {
  id: string; slug: string; name: string; service: string; prefix: string; default_minutes: number;
}
interface TokenRow {
  id: string; number: number; nickname: string; status: Status; source: "qr" | "walkin"; rank: number;
  priority_reason: string | null; call_count: number; push: unknown; lang: string; alerted_at: string | null;
}
export interface PushJob { subscription: unknown; lang: string; label: string; kind: "near" | "called"; }

const hash = (secret: string) => createHash("sha256").update(secret).digest("hex");
const QUEUE_ORDER = "rank, ranked_at, number";

export async function getCounter(db: Db, slug: string): Promise<Counter | null> {
  const [row] = await db.query<Counter>(
    "select id, slug, name, service, prefix, default_minutes from counters where slug = $1", [slug]);
  return row ?? null;
}

/** Everyone being served (first) and waiting (in calling order). */
async function activeQueue(db: Db, counterId: string): Promise<TokenRow[]> {
  return db.query<TokenRow>(
    `select id, number, nickname, status, source, rank, priority_reason, call_count, push, lang, alerted_at
     from tokens where counter_id = $1 and status in ('called', 'waiting')
     order by (status = 'called') desc, ${QUEUE_ORDER}`, [counterId]);
}

async function serviceAverage(db: Db, counter: Counter): Promise<number> {
  const rows = await db.query<{ s: number }>(
    `select extract(epoch from served_at - called_at)::float8 as s from tokens
     where counter_id = $1 and status = 'served' order by served_at desc limit ${SAMPLE_SIZE}`, [counter.id]);
  return averageMinutes(rows.map((r) => Number(r.s)), counter.default_minutes);
}

export async function join(db: Db, counter: Counter, nickname: string, lang: string) {
  const secret = randomBytes(18).toString("base64url");
  const [t] = await db.query<{ number: number }>(
    "select number from issue_token($1, $2, $3, 'qr', $4, 'visitor')", [counter.id, nickname, hash(secret), lang]);
  return { secret, label: tokenLabel(counter.prefix, t.number) };
}

export async function addWalkIn(db: Db, counter: Counter, nickname: string, actor: string) {
  const [t] = await db.query<{ number: number }>(
    "select number from issue_token($1, $2, null, 'walkin', 'en', $3)", [counter.id, nickname, actor]);
  return tokenLabel(counter.prefix, t.number);
}

export async function act(db: Db, counterId: string, action: Action, tokenId: string | null, reason: string | null, actor: string) {
  const [row] = await db.query<{ id: string }>(
    "select queue_action($1, $2, $3, $4, $5) as id", [counterId, action, tokenId, reason, actor]);
  return row.id;
}

/** What the waiting-room screen may show: token numbers and queue size, never names. */
export async function publicView(db: Db, counter: Counter) {
  const queue = await activeQueue(db, counter.id);
  const current = queue.find((t) => t.status === "called");
  const waiting = queue.filter((t) => t.status === "waiting");
  const recent = await db.query<{ number: number }>(
    "select number from tokens where counter_id = $1 and status = 'served' order by served_at desc limit 3", [counter.id]);
  return {
    name: counter.name, service: counter.service,
    recent: recent.map((t) => tokenLabel(counter.prefix, t.number)),
    serving: current ? tokenLabel(counter.prefix, current.number) : null,
    callCount: current?.call_count ?? 0,
    next: waiting.slice(0, 4).map((t) => tokenLabel(counter.prefix, t.number)),
    waiting: waiting.length,
  };
}

/** The name to speak for a token that is being served or is about to be. Only the voice uses this. */
export async function nameToCall(db: Db, counter: Counter, label: string) {
  const queue = await activeQueue(db, counter.id);
  const token = queue.slice(0, 5).find((t) => tokenLabel(counter.prefix, t.number) === label);
  return token ? { nickname: token.nickname, called: token.status === "called" } : null;
}

async function findBySecret(db: Db, secret: string) {
  const [row] = await db.query<{ id: string; counter_id: string; slug: string; number: number; nickname: string; status: Status; call_count: number }>(
    `select t.id, t.counter_id, c.slug, t.number, t.nickname, t.status, t.call_count
     from tokens t join counters c on c.id = t.counter_id where t.secret_hash = $1`, [hash(secret)]);
  return row ?? null;
}

/** A visitor's own token. The secret link is the only way to reach it. */
export async function visitorView(db: Db, secret: string) {
  const token = await findBySecret(db, secret);
  if (!token) return null;
  const counter = (await getCounter(db, token.slug))!;
  const queue = await activeQueue(db, counter.id);
  const index = queue.findIndex((t) => t.id === token.id);
  const current = queue.find((t) => t.status === "called");
  const ahead = token.status === "waiting" && index > 0 ? index : 0;
  return {
    label: tokenLabel(counter.prefix, token.number), nickname: token.nickname, status: token.status,
    callCount: token.call_count, slug: counter.slug, counterName: counter.name, service: counter.service,
    serving: current ? tokenLabel(counter.prefix, current.number) : null,
    ahead, queueSize: queue.length,
    waitMinutes: waitMinutes(ahead, await serviceAverage(db, counter)),
    near: token.status === "waiting" && shouldAlert(ahead),
  };
}

export async function visitorLeave(db: Db, secret: string) {
  const token = await findBySecret(db, secret);
  if (!token) throw new Error("NOT_FOUND");
  await act(db, token.counter_id, "leave", token.id, null, "visitor");
  return token.counter_id;
}

export async function savePush(db: Db, secret: string, subscription: object, lang: string) {
  await db.query("update tokens set push = $2::text::jsonb, lang = $3 where secret_hash = $1",
    [hash(secret), JSON.stringify(subscription), lang]);
}

export async function staffView(db: Db, counter: Counter) {
  const [queue, skipped, log, average] = await Promise.all([
    activeQueue(db, counter.id),
    db.query<TokenRow>("select id, number, nickname, source, status from tokens where counter_id = $1 and status = 'skipped' order by number desc limit 20", [counter.id]),
    db.query<{ number: number; actor: string; action: string; reason: string | null; created_at: string }>(
      `select t.number, a.actor, a.action, a.reason, a.created_at from audit_log a join tokens t on t.id = a.token_id
       where a.counter_id = $1 order by a.id desc limit 15`, [counter.id]),
    serviceAverage(db, counter),
  ]);
  const view = (t: TokenRow) => ({
    id: t.id, label: tokenLabel(counter.prefix, t.number), nickname: t.nickname, source: t.source,
    priority: t.priority_reason ?? null,
  });
  const current = queue.find((t) => t.status === "called");
  return {
    name: counter.name, service: counter.service, averageMinutes: Math.round(average * 10) / 10,
    current: current ? view(current) : null,
    waiting: queue.filter((t) => t.status === "waiting").map(view),
    skipped: skipped.map(view),
    log: log.map((l) => ({ ...l, label: tokenLabel(counter.prefix, l.number) })),
  };
}

/**
 * Collects the pushes that are due after a queue change and marks "near" alerts as sent.
 * `calledId` is the token just called or recalled, if any.
 */
export async function duePushes(db: Db, counter: Counter, calledId: string | null): Promise<PushJob[]> {
  const queue = await activeQueue(db, counter.id);
  const jobs: PushJob[] = [];
  for (const [ahead, t] of queue.entries()) {
    const label = tokenLabel(counter.prefix, t.number);
    if (t.status === "called") {
      if (t.id === calledId && t.push) jobs.push({ subscription: t.push, lang: t.lang, label, kind: "called" });
    } else if (t.push && !t.alerted_at && shouldAlert(ahead)) {
      // The "is null" check stops two requests from sending the same alert.
      const claimed = await db.query("update tokens set alerted_at = now() where id = $1 and alerted_at is null returning id", [t.id]);
      if (claimed.length) jobs.push({ subscription: t.push, lang: t.lang, label, kind: "near" });
    }
  }
  return jobs;
}

/** Today's numbers (India time) for the counter's admin. */
export async function dailySummary(db: Db, counter: Counter) {
  const today = "(created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date";
  const [[totals], [peak]] = await Promise.all([
    db.query<{ served: number; skipped: number; joined: number; wait: number | null }>(
      `select count(*) filter (where status = 'served')::int as served, count(*) filter (where status = 'skipped')::int as skipped,
        count(*)::int as joined, avg(extract(epoch from called_at - created_at) / 60) filter (where status = 'served')::float8 as wait
       from tokens where counter_id = $1 and ${today}`, [counter.id]),
    db.query<{ hour: number }>(
      `select extract(hour from created_at at time zone 'Asia/Kolkata')::int as hour from tokens
       where counter_id = $1 and ${today} group by 1 order by count(*) desc, 1 limit 1`, [counter.id]),
  ]);
  return { served: totals.served, skipped: totals.skipped, joined: totals.joined,
    averageWait: totals.wait === null ? null : Math.round(totals.wait), peakHour: peak?.hour ?? null };
}
