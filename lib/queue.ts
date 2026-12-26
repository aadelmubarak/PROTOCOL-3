import { createHash, randomBytes } from "node:crypto";
import type { Db } from "./db";
import { averageMinutes, beforeClosing, rangeScore, waitRange, type PastWait, shouldAlert, shouldGo, tokenLabel, waitMinutes, SAMPLE_SIZE } from "./estimate";

export type Action = "call_next" | "serve" | "skip" | "recall" | "priority" | "leave" | "later";
export type Status = "waiting" | "called" | "served" | "skipped" | "left";

export interface Counter {
  id: string; slug: string; name: string; service: string; prefix: string; default_minutes: number;
  joining_open: boolean; paused_until: string | Date | null; pause_reason: PauseReason | null;
  closes_at: string | Date | null; day_over: boolean;
}
export const PAUSE_REASONS = ["break", "emergency", "technical"] as const;
export type PauseReason = (typeof PAUSE_REASONS)[number];
interface TokenRow {
  id: string; number: number; nickname: string; status: Status; source: "qr" | "walkin"; rank: number;
  priority_reason: string | null; call_count: number; push: unknown; lang: string; alerted_at: string | null;
  travel_minutes: number; go_alerted_at: string | null; late: boolean;
}
export interface PushJob { subscription: unknown; lang: string; label: string; kind: "near" | "called" | "go"; }

const hash = (secret: string) => createHash("sha256").update(secret).digest("hex");
const QUEUE_ORDER = "rank, ranked_at, number";

export async function getCounter(db: Db, slug: string): Promise<Counter | null> {
  const [row] = await db.query<Counter>(
    "select id, slug, name, service, prefix, default_minutes, joining_open, paused_until, pause_reason, closes_at, day_over from counters where slug = $1", [slug]);
  return row ?? null;
}

/** The pause in force now, with the minutes left, or null. It ends by itself. */
function pauseNow(counter: Counter) {
  const left = counter.paused_until ? new Date(counter.paused_until).getTime() - Date.now() : 0;
  return left > 0 ? { minutes: Math.ceil(left / 60_000), reason: counter.pause_reason ?? "break" } : null;
}

/** Staff pause the counter for some minutes with a reason everyone can see; 0 minutes resumes. */
export async function pause(db: Db, counterId: string, minutes: number, reason: PauseReason, actor: string) {
  await db.query(
    `with changed as (update counters set paused_until = case when $2::int > 0 then now() + make_interval(mins => $2::int) end,
       pause_reason = $3 where id = $1 returning id)
     insert into audit_log (counter_id, actor, action, reason)
       select id, $4, case when $2::int > 0 then 'pause' else 'resume' end, case when $2::int > 0 then $3 || ', ' || $2::int || ' min' end from changed`,
    [counterId, minutes, reason, actor]);
}

/** Opens or closes the queue to new QR visitors. Staff can still add walk-ins. */
export async function setJoining(db: Db, counterId: string, open: boolean, actor: string) {
  await db.query(
    `with changed as (update counters set joining_open = $2::boolean where id = $1 returning id)
     insert into audit_log (counter_id, actor, action) select id, $3, case when $2::boolean then 'open' else 'close' end from changed`,
    [counterId, open, actor]);
}

/** Today's closing time as HH:MM in India, or null to clear it. */
export async function setClosing(db: Db, counterId: string, time: string | null) {
  await db.query(
    `update counters set closes_at = case when $2::text is not null
       then ((now() at time zone 'Asia/Kolkata')::date + $2::text::time) at time zone 'Asia/Kolkata' end where id = $1`, [counterId, time]);
}

/** Finishes the day and keeps everyone's place for the next one, or opens again. */
export async function setDayOver(db: Db, counterId: string, over: boolean, actor: string) {
  await db.query(
    `with changed as (update counters set day_over = $2::boolean, joining_open = not $2::boolean, paused_until = null, closes_at = null
         where id = $1 returning id),
       kept as (update tokens set quoted_minutes = null where counter_id = $1 and status = 'waiting' and $2::boolean)
     insert into audit_log (counter_id, actor, action) select id, $3, case when $2::boolean then 'day_over' else 'day_open' end from changed`,
    [counterId, over, actor]);
}

/** Closing time and the minutes left. Forgotten 6 hours after it passes, so yesterday's never shows. */
function closing(counter: Counter) {
  if (!counter.closes_at) return null;
  const at = new Date(counter.closes_at);
  const left = Math.round((at.getTime() - Date.now()) / 60_000);
  if (left < -360) return null;
  return { left: Math.max(0, left), time: at.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).toUpperCase() };
}

/** Recent waits here beside what each person was first told. */
async function pastWaits(db: Db, counterId: string): Promise<PastWait[]> {
  return db.query<PastWait>(
    `select quoted_minutes as quoted, quoted_low as low, quoted_high as high, (extract(epoch from called_at - created_at) / 60)::float8 as actual
     from tokens where counter_id = $1 and quoted_minutes > 0 and call_count = 1 and called_at is not null order by called_at desc limit 40`, [counterId]);
}

/** The wait for someone with this many people ahead: estimate, honest range and whether today is likely. */
async function forecast(db: Db, counter: Counter, ahead: number) {
  const [average, past] = await Promise.all([serviceAverage(db, counter), pastWaits(db, counter.id)]);
  const paused = pauseNow(counter)?.minutes ?? 0;
  const estimate = waitMinutes(ahead, average);
  const range = waitRange(estimate, past);
  const low = range.low + paused, high = range.high + paused, close = closing(counter);
  return { wait: estimate + paused, low, high, score: rangeScore(past), closes: close?.time ?? null,
    today: close && !counter.day_over ? beforeClosing(low, high, close.left) : null };
}

/** Everyone being served (first) and waiting (in calling order). */
async function activeQueue(db: Db, counterId: string): Promise<TokenRow[]> {
  return db.query<TokenRow>(
    `select id, number, nickname, status, source, rank, priority_reason, call_count, push, lang, alerted_at, travel_minutes, go_alerted_at,
       coalesce(status = 'waiting' and quoted_minutes is not null and extract(epoch from now() - created_at) / 60 > quoted_high * 1.5 + 5, false) as late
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
  const [t] = await db.query<{ id: string; number: number }>(
    "select id, number from issue_token($1, $2, $3, 'qr', $4, 'visitor')", [counter.id, nickname, hash(secret), lang]);
  await quote(db, counter, t.id);
  return { secret, label: tokenLabel(counter.prefix, t.number) };
}

/** Remembers the first wait a visitor was told, so later estimates can learn from how right it was. */
async function quote(db: Db, counter: Counter, tokenId: string) {
  const ahead = (await activeQueue(db, counter.id)).findIndex((t) => t.id === tokenId);
  const f = await forecast(db, counter, ahead);
  if (ahead > 0 && !counter.day_over) {
    await db.query("update tokens set quoted_minutes = $2, quoted_low = $3, quoted_high = $4 where id = $1", [tokenId, f.wait, f.low, f.high]);
  }
}

export async function addWalkIn(db: Db, counter: Counter, nickname: string, actor: string) {
  const secret = randomBytes(18).toString("base64url");
  const [t] = await db.query<{ id: string; number: number }>(
    "select id, number from issue_token($1, $2, $3, 'walkin', 'en', $4)", [counter.id, nickname, hash(secret), actor]);
  await quote(db, counter, t.id);
  return { secret, label: tokenLabel(counter.prefix, t.number) };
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
    name: counter.name, service: counter.service, open: counter.joining_open, pause: pauseNow(counter),
    recent: recent.map((t) => tokenLabel(counter.prefix, t.number)),
    serving: current ? tokenLabel(counter.prefix, current.number) : null,
    callCount: current?.call_count ?? 0,
    next: waiting.slice(0, 4).map((t) => tokenLabel(counter.prefix, t.number)),
    waiting: waiting.length, dayOver: counter.day_over,
  };
}

/** The public view plus what a new visitor should know before joining: the likely wait, and if today is realistic. */
export async function joinView(db: Db, counter: Counter) {
  const view = await publicView(db, counter);
  const { low, high, today, closes } = await forecast(db, counter, view.waiting + (view.serving ? 1 : 0));
  return { ...view, low, high, today, closes };
}

/** The name to speak for a token that is being served or is about to be. Only the voice uses this. */
export async function nameToCall(db: Db, counter: Counter, label: string) {
  const queue = await activeQueue(db, counter.id);
  const token = queue.slice(0, 5).find((t) => tokenLabel(counter.prefix, t.number) === label);
  return token ? { nickname: token.nickname, called: token.status === "called" } : null;
}

async function findBySecret(db: Db, secret: string) {
  const [row] = await db.query<{ id: string; counter_id: string; slug: string; number: number; nickname: string; status: Status; call_count: number; created_at: string; help_seconds: number | null; help_seen_by: string | null }>(
    `select t.id, t.counter_id, c.slug, t.number, t.nickname, t.status, t.call_count, t.created_at, t.help_seen_by,
       extract(epoch from now() - t.help_at)::float8 as help_seconds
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
  const pause = pauseNow(counter);
  const [{ wait, ...expected }, [record]] = await Promise.all([
    forecast(db, counter, ahead),
    db.query<{ id: string | null; hash: string | null; priorities: number }>(
      `select (select count(*)::int from audit_log where counter_id = $1 and action = 'priority' and token_id <> $2 and created_at > $3) as priorities,
        last.id::text as id, last.hash from (select 1) one
       left join lateral (select a.id, a.hash from audit_log a where a.counter_id = $1 and a.hash is not null order by a.id desc limit 1) last on true`,
      [counter.id, token.id, token.created_at]),
  ]);
  const travel = queue[index]?.travel_minutes ?? 0;
  return {
    label: tokenLabel(counter.prefix, token.number), nickname: token.nickname, status: token.status,
    callCount: token.call_count, slug: counter.slug, counterName: counter.name, service: counter.service,
    serving: current ? tokenLabel(counter.prefix, current.number) : null,
    ahead, queueSize: queue.length,
    pause, canWait: token.status === "waiting" && index < queue.length - 1,
    ...expected, dayOver: counter.day_over, record,
    help: token.help_seconds === null ? null : { seconds: Math.round(token.help_seconds), seenBy: token.help_seen_by },
    waitMinutes: wait, travel, goNow: token.status === "waiting" && shouldGo(wait, travel),
    near: token.status === "waiting" && shouldAlert(ahead),
  };
}

/** "I need help now": shows on the staff screen until someone answers. It never changes the order by itself. */
export async function askHelp(db: Db, secret: string, needed: boolean) {
  const rows = await db.query(
    `with t as (update tokens set help_at = case when $2::boolean then coalesce(help_at, now()) end,
         help_seen_by = case when $2::boolean then help_seen_by end
       where secret_hash = $1 and status in ('waiting', 'called', 'skipped') returning id, counter_id)
     insert into audit_log (counter_id, token_id, actor, action)
       select counter_id, id, 'visitor', case when $2::boolean then 'help' else 'help_end' end from t returning id`, [hash(secret), needed]);
  if (!rows.length) throw new Error("INVALID_ACTION");
}

/** A staff member says they are coming, or closes the call once the person is looked after. */
export async function answerHelp(db: Db, counterId: string, tokenId: string, done: boolean, actor: string) {
  const rows = await db.query(
    `with t as (update tokens set help_seen_by = case when not $3::boolean then $4 end, help_at = case when not $3::boolean then help_at end
       where id = $2 and counter_id = $1 and help_at is not null returning id)
     insert into audit_log (counter_id, token_id, actor, action)
       select $1, id, $4, case when $3::boolean then 'help_end' else 'help_seen' end from t returning id`, [counterId, tokenId, done, actor]);
  if (!rows.length) throw new Error("INVALID_ACTION");
}

/** The queue record anyone may read: numbers, actions and times. Never names, staff or the written reasons. */
export async function publicRecord(db: Db, counter: Counter, from: string | null) {
  const rows = await db.query<{ id: string; number: number | null; action: string; ms: string; hash: string }>(
    `select * from (select a.id, a.id::text as key, t.number, a.action, floor(extract(epoch from a.created_at) * 1000)::bigint::text as ms, a.hash
       from audit_log a left join tokens t on t.id = a.token_id
       where a.counter_id = $1 and a.hash is not null and ($2::bigint is null or a.id >= $2::bigint)
       order by case when $2::bigint is null then -a.id else a.id end limit $3) s order by s.id`, [counter.id, from, from ? 2000 : 40]);
  return { name: counter.name, prefix: counter.prefix, entries: rows.map(({ id, number, action, ms, hash }) => ({ id: String(id), number, action, ms, hash })) };
}

export async function visitorLeave(db: Db, secret: string) {
  const token = await findBySecret(db, secret);
  if (!token) throw new Error("NOT_FOUND");
  await act(db, token.counter_id, "leave", token.id, null, "visitor");
  return token.counter_id;
}

/** "I need more time": the next two people go first. Returns the counter, whose order has changed. */
export async function visitorLater(db: Db, secret: string) {
  const token = await findBySecret(db, secret);
  if (!token) throw new Error("NOT_FOUND");
  await act(db, token.counter_id, "later", token.id, null, "visitor");
  return (await getCounter(db, token.slug))!;
}

/** How many minutes away the visitor is, so the alert can come in time to walk back. */
export async function setTravel(db: Db, secret: string, minutes: number) {
  await db.query("update tokens set travel_minutes = $2, go_alerted_at = null where secret_hash = $1", [hash(secret), minutes]);
}

/** Each token gets a fixed number of voice questions, so nobody can run up the voice bill. */
export const MAX_ASKS = 30;
export async function spendAsk(db: Db, secret: string) {
  const [row] = await db.query<{ asks: number }>("update tokens set asks = asks + 1 where secret_hash = $1 returning asks", [hash(secret)]);
  if (!row) throw new Error("NOT_FOUND");
  if (row.asks > MAX_ASKS) throw new Error("TOO_MANY_ASKS");
}

/** Spoken names happen before anyone has a token, so the limit is per counter: 60 in 10 minutes. */
export const MAX_NAME_ASKS = 60;
export async function spendNameAsk(db: Db, counterId: string) {
  const [row] = await db.query<{ name_asks: number }>(
    `update counters set
       name_asks = case when name_asks_from < now() - interval '10 minutes' then 1 else name_asks + 1 end,
       name_asks_from = case when name_asks_from < now() - interval '10 minutes' then now() else name_asks_from end
     where id = $1 returning name_asks`, [counterId]);
  if (row.name_asks > MAX_NAME_ASKS) throw new Error("TOO_MANY_NAMES");
}

export async function savePush(db: Db, secret: string, subscription: object, lang: string) {
  await db.query("update tokens set push = $2::text::jsonb, lang = $3 where secret_hash = $1",
    [hash(secret), JSON.stringify(subscription), lang]);
}

export async function staffView(db: Db, counter: Counter) {
  const [queue, skipped, log, average, help] = await Promise.all([
    activeQueue(db, counter.id),
    db.query<TokenRow>("select id, number, nickname, source, status from tokens where counter_id = $1 and status = 'skipped' order by number desc limit 20", [counter.id]),
    db.query<{ number: number | null; actor: string; action: string; reason: string | null; created_at: string }>(
      `select t.number, a.actor, a.action, a.reason, a.created_at from audit_log a left join tokens t on t.id = a.token_id
       where a.counter_id = $1 order by a.id desc limit 15`, [counter.id]),
    serviceAverage(db, counter),
    db.query<TokenRow & { minutes: number; help_seen_by: string | null }>(
      `select id, number, nickname, status, source, priority_reason, help_seen_by, floor(extract(epoch from now() - help_at) / 60)::int as minutes
       from tokens where counter_id = $1 and help_at is not null and status in ('waiting', 'called', 'skipped') order by help_at`, [counter.id]),
  ]);
  const view = (t: TokenRow) => ({
    id: t.id, label: tokenLabel(counter.prefix, t.number), nickname: t.nickname, source: t.source,
    priority: t.priority_reason ?? null, late: t.late ?? false,
  });
  const current = queue.find((t) => t.status === "called");
  return {
    name: counter.name, service: counter.service, open: counter.joining_open, pause: pauseNow(counter), averageMinutes: Math.round(average * 10) / 10,
    dayOver: counter.day_over, closes: closing(counter)?.time ?? null,
    help: help.map((t) => ({ ...view(t), waiting: t.status === "waiting", minutes: t.minutes, seenBy: t.help_seen_by })),
    current: current ? view(current) : null,
    waiting: queue.filter((t) => t.status === "waiting").map(view),
    skipped: skipped.map(view),
    log: log.map((l) => ({ ...l, label: l.number === null ? "Counter" : tokenLabel(counter.prefix, l.number) })),
  };
}

/**
 * Collects the pushes that are due after a queue change and marks "near" alerts as sent.
 * `calledId` is the token just called or recalled, if any.
 */
export async function duePushes(db: Db, counter: Counter, calledId: string | null): Promise<PushJob[]> {
  const queue = await activeQueue(db, counter.id);
  const jobs: PushJob[] = [];
  const average = await serviceAverage(db, counter);
  const paused = pauseNow(counter)?.minutes ?? 0;
  for (const [ahead, t] of queue.entries()) {
    const label = tokenLabel(counter.prefix, t.number);
    if (t.status === "called") {
      if (t.id === calledId && t.push) jobs.push({ subscription: t.push, lang: t.lang, label, kind: "called" });
    } else if (t.push && !t.alerted_at && shouldAlert(ahead)) {
      // The "is null" check stops two requests from sending the same alert.
      const claimed = await db.query("update tokens set alerted_at = now() where id = $1 and alerted_at is null returning id", [t.id]);
      if (claimed.length) jobs.push({ subscription: t.push, lang: t.lang, label, kind: "near" });
    } else if (t.push && !t.go_alerted_at && !shouldAlert(ahead) && shouldGo(waitMinutes(ahead, average) + paused, t.travel_minutes)) {
      const claimed = await db.query("update tokens set go_alerted_at = now() where id = $1 and go_alerted_at is null returning id", [t.id]);
      if (claimed.length) jobs.push({ subscription: t.push, lang: t.lang, label, kind: "go" });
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
