"use client";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { QrCode } from "@/components/qr";
import { Arrow, Button, Card, Field, Problem, Shell } from "@/components/ui";
import { api, chime, useLive } from "@/lib/client";
import type { dailySummary, staffView } from "@/lib/queue";

type View = Awaited<ReturnType<typeof staffView>> & { me: { name: string; role: "admin" | "staff" } };
type Item = View["waiting"][number];
const REASONS = ["Clinical priority", "Pregnant", "Elderly", "Disability", "With a small child"];
const VERBS: Record<string, string> = {
  call_next: "called", serve: "served", skip: "skipped", recall: "recalled", priority: "priority", leave: "left", later: "let others go first", pause: "paused", resume: "resumed", open: "opened to new tokens", close: "closed to new tokens", day_over: "finished for the day, places kept", day_open: "opened again",
  help: "asked for help", help_seen: "call for help answered", help_end: "call for help closed",
  "join:qr": "joined by QR", "join:walkin": "added as walk-in",
};

function Login({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError("");
    try { await api(`/api/counters/${slug}/login`, Object.fromEntries(new FormData(e.currentTarget))); onDone(); }
    catch (err) { setError((err as Error).message); }
  }
  return (
    <Shell>
      <h1 className="text-4xl font-semibold">Staff login</h1>
      <form onSubmit={submit} className="space-y-4">
        <Field name="name" label="Your name" required maxLength={30} autoComplete="username" />
        <Field name="passcode" label="Passcode" type="password" required autoComplete="current-password" />
        <Problem>{error}</Problem>
        <Button type="submit" className="w-full">Log in <Arrow /></Button>
      </form>
    </Shell>
  );
}

function Who({ item }: { item: Item }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-xl font-bold">{item.label} <span className="font-normal break-words">{item.nickname}</span></p>
      <p className="text-base text-muted">
        {item.source === "walkin" && "Walk-in, no phone"}{item.source === "walkin" && item.priority && " · "}
        {item.priority && <span className="font-semibold text-ink">Priority: {item.priority}</span>}
        {item.late && <span className="block font-semibold text-red-800">Waiting much longer than expected</span>}
      </p>
    </div>
  );
}

const PAUSES = { break: "Short break", emergency: "Emergency", technical: "Technical problem" };
/** Tells everyone waiting why the counter has stopped, and stops new tokens at closing time. */
function CounterControls({ data, busy, send }: { data: View; busy: boolean; send: (...steps: object[]) => Promise<boolean> }) {
  const [minutes, setMinutes] = useState(10);
  return (
    <Card className="space-y-3">
      <h2 className="text-xl font-bold">{data.pause ? `Paused, ${data.pause.minutes} min left` : "Pause the counter"}</h2>
      {data.pause ? <>
        <p className="text-muted">{PAUSES[data.pause.reason]}. Everyone waiting can see this.</p>
        <Button kind="lime" className="w-full" disabled={busy} onClick={() => send({ action: "pause", minutes: 0, reason: "break" })}>Resume now</Button>
      </> : <>
        <div role="group" aria-label="Minutes" className="grid grid-cols-4 gap-2">{[5, 10, 15, 30].map((m) => (
          <Button key={m} kind={m === minutes ? "primary" : "plain"} aria-pressed={m === minutes} className="!px-1 whitespace-nowrap" onClick={() => setMinutes(m)}>{m} min</Button>))}</div>
        <p className="text-muted">Choose the reason to start. Phones and the waiting room screen show it.</p>
        <div className="flex flex-wrap gap-2">{Object.entries(PAUSES).map(([reason, label]) => (
          <Button key={reason} kind="plain" disabled={busy} onClick={() => send({ action: "pause", minutes, reason })}>{label}</Button>))}</div>
      </>}
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <p><b className="block">{data.open ? "Taking new tokens" : "New tokens are closed"}</b><span className="text-muted">{data.open ? "Close before the end of the day." : "You can still add walk-ins."}</span></p>
        <Button kind="plain" className="shrink-0" disabled={busy} onClick={() => send({ action: "joining", open: !data.open })}>{data.open ? "Close" : "Open"}</Button>
      </div>
    </Card>
  );
}

/** The closing time drives "Will I be seen today?" on every phone. Finishing the day keeps everyone's place. */
function DayControls({ data, busy, send }: { data: View; busy: boolean; send: (...steps: object[]) => Promise<boolean> }) {
  const [time, setTime] = useState("");
  if (data.dayOver) return (
    <Card className="space-y-3">
      <h2 className="text-xl font-bold">Finished for the day</h2>
      <p className="text-muted">{data.waiting.length} waiting {data.waiting.length === 1 ? "person keeps their" : "people keep their"} place.</p>
      <Button kind="lime" className="w-full" disabled={busy} onClick={() => send({ action: "day_over", over: false })}>Open again</Button>
    </Card>);
  return (
    <Card className="space-y-3">
      <h2 className="text-xl font-bold">{data.closes ? `Closing at ${data.closes}` : "Closing time today"}</h2>
      <p className="text-muted">Phones tell people whether they are likely to be seen before then.</p>
      <form className="flex items-end gap-2" onSubmit={async (e) => { e.preventDefault(); if (await send({ action: "closing", time })) setTime(""); }}>
        <div className="min-w-0 grow"><Field label="Time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} /></div>
        <Button type="submit" className="mb-0.5" disabled={busy || !time}>Set</Button>
        {data.closes && <Button kind="plain" className="mb-0.5" disabled={busy} onClick={() => send({ action: "closing", time: null })}>Clear</Button>}
      </form>
      <Button kind="plain" className="w-full" disabled={busy} onClick={() => { if (window.confirm("Finish for today? New tokens close and everyone waiting keeps their place.")) void send({ action: "day_over", over: true }); }}>Finish the day, keep places</Button>
    </Card>);
}

/** Someone waiting has asked for help. It repeats its sound until a staff member answers. */
function HelpAlarm({ calls, busy, send }: { calls: View["help"]; busy: boolean; send: (...steps: object[]) => Promise<boolean> }) {
  const unanswered = calls.filter((c) => !c.seenBy).map((c) => c.id).join();
  useEffect(() => {
    if (!unanswered) return;
    chime();
    const timer = setInterval(chime, 5000);
    return () => clearInterval(timer);
  }, [unanswered]);
  return calls.map((c) => (
    <section key={c.id} role="alert" className={`space-y-3 rounded-3xl p-5 ${c.seenBy ? "bg-red-50 text-red-900" : "bg-red-800 text-white"}`}>
      <p className="text-2xl leading-snug font-bold break-words">{c.label} {c.nickname} needs help<span className="block text-lg font-normal">{c.seenBy ? `${c.seenBy} is going to them.` : c.minutes ? `Not answered for ${c.minutes} min` : "Just now"}</span></p>
      <div className="flex flex-wrap gap-2">
        {!c.seenBy && <Button kind="lime" disabled={busy} onClick={() => send({ action: "help", tokenId: c.id, done: false })}>I am going to them</Button>}
        {c.waiting && !c.priority && <Button kind="plain" disabled={busy} onClick={() => send({ action: "priority", tokenId: c.id, reason: "Asked for help while waiting" })}>Move ahead</Button>}
        {c.seenBy && <Button kind="plain" disabled={busy} onClick={() => send({ action: "help", tokenId: c.id, done: true })}>They are looked after</Button>}
      </div>
    </section>));
}

interface Slip { label: string; secret: string; nickname: string; }
/** A paper token for someone without a phone. Family can scan it to follow the same token. */
function TokenSlip({ slip, counter, onDone }: { slip: Slip; counter: string; onDone: () => void }) {
  return (
    <Card className="slip space-y-2 text-center">
      <p>{counter}</p>
      <p className="text-6xl leading-none font-bold">{slip.label}</p>
      <p className="text-xl break-words">{slip.nickname}</p>
      <QrCode path={`/t/${slip.secret}`} label={`QR code to follow ${slip.label}`} className="mx-auto w-40" />
      <p className="leading-snug">Scan to follow this token on any phone.</p>
      <div className="flex justify-center gap-2 pt-2 print:hidden"><Button onClick={() => window.print()}>Print slip</Button><Button kind="plain" onClick={onDone}>Done</Button></div>
    </Card>
  );
}

function AdminTools({ slug }: { slug: string }) {
  const { data } = useLive<Awaited<ReturnType<typeof dailySummary>>>(`/api/counters/${slug}/summary`, 15000);
  const [note, setNote] = useState("");
  const hour = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
  async function addStaff(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    try { await api(`/api/counters/${slug}/staff`, Object.fromEntries(new FormData(form))); form.reset(); setNote("Staff member added."); }
    catch (err) { setNote((err as Error).message); }
  }
  return <>
    <Card>
      <h2 className="mb-3 text-xl font-bold">Today</h2>
      <dl className="grid grid-cols-2 gap-3">
        {[["Served", data?.served], ["Skipped", data?.skipped],
          ["Average wait", data?.averageWait == null ? "—" : `${data.averageWait} min`],
          ["Busiest hour", data?.peakHour == null ? "—" : hour(data.peakHour)]].map(([k, v]) => (
          <div key={k}><dt className="text-muted">{k}</dt><dd className="text-2xl font-bold">{v ?? "—"}</dd></div>
        ))}
      </dl>
    </Card>
    <Card>
      <h2 className="mb-3 text-xl font-bold">Add a staff login</h2>
      <form onSubmit={addStaff} className="space-y-3">
        <Field name="name" label="Staff name" required maxLength={30} autoComplete="off" />
        <Field name="passcode" label="Passcode" type="password" required minLength={6} autoComplete="new-password" />
        <Button type="submit" kind="plain" className="w-full">Add staff</Button>
        <p role="status">{note}</p>
      </form>
    </Card>
  </>;
}

export default function StaffPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, offline, refresh } = useLive<View>(`/api/counters/${slug}/queue`, 2500);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [slip, setSlip] = useState<Slip | null>(null);
  const [prioritising, setPrioritising] = useState<string | null>(null);

  async function send(...steps: object[]) {
    setBusy(true); setProblem("");
    let ok = true;
    try { for (const step of steps) await api(`/api/counters/${slug}/queue`, step); }
    catch (e) { ok = false; setProblem((e as Error).message); }
    await refresh();
    setBusy(false);
    return ok;
  }
  async function addWalkIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const nickname = String(new FormData(form).get("nickname"));
    setBusy(true); setProblem("");
    try {
      setSlip({ ...(await api<Omit<Slip, "nickname">>(`/api/counters/${slug}/queue`, { action: "walkin", nickname })), nickname });
      form.reset();
    } catch (err) { setProblem((err as Error).message); }
    await refresh();
    setBusy(false);
  }
  async function prioritise(e: FormEvent<HTMLFormElement>, tokenId: string) {
    e.preventDefault();
    if (await send({ action: "priority", tokenId, reason: new FormData(e.currentTarget).get("reason") })) setPrioritising(null);
  }

  if (error?.status === 401) return <Login slug={slug} onDone={refresh} />;
  if (error) return <Shell><Problem>{error.message}</Problem></Shell>;
  if (!data) return <Shell><p>Loading…</p></Shell>;
  const { current } = data;

  return (
    <Shell wide right={
      <div className="flex items-center gap-3 text-white">
        <span>{data.me.name}</span>
        <Button kind="ghost" onClick={async () => { await api("/api/logout", {}); await refresh(); }}>Log out</Button>
      </div>}>
      <h1 className="text-3xl font-semibold sm:text-4xl">{data.name} {data.service && <span className="font-normal text-muted">· {data.service}</span>}</h1>
      {offline && <p role="status" className="rounded-xl bg-lime-soft px-4 py-3 font-semibold">Reconnecting… the queue is safe.</p>}
      <Problem>{problem}</Problem>
      <HelpAlarm calls={data.help} busy={busy} send={send} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-3xl bg-ink p-5 text-paper">
            <h2 className="text-lg">At the counter</h2>
            {current ? <>
              <motion.p key={current.label} initial={{ x: 80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="text-8xl leading-none font-bold tracking-tight text-lime">{current.label}</motion.p>
              <p className="mb-5 text-xl">{current.nickname}{current.priority && ` · Priority: ${current.priority}`}</p>
              {data.waiting.length > 0 && <Button kind="lime" className="mb-2 w-full text-lg" disabled={busy}
                onClick={() => send({ action: "serve", tokenId: current.id }, { action: "call_next" })}>Served, call {data.waiting[0].label} <Arrow dark /></Button>}
              <div className="grid grid-cols-3 gap-2">
                <Button kind={data.waiting.length ? "ghost" : "lime"} disabled={busy} onClick={() => send({ action: "serve", tokenId: current.id })}>Served</Button>
                <Button kind="ghost" disabled={busy} onClick={() => send({ action: "recall", tokenId: current.id })}>Call again</Button>
                <Button kind="ghost" disabled={busy} onClick={() => send({ action: "skip", tokenId: current.id })}>Skip</Button>
              </div>
            </> : <>
              <p className="my-5 text-4xl font-semibold">{data.waiting.length ? `${data.waiting[0].label} is next` : "Nobody is waiting"}</p>
              <Button kind="lime" className="w-full text-lg" disabled={busy || !data.waiting.length} onClick={() => send({ action: "call_next" })}>Call next <Arrow dark /></Button>
            </>}
          </section>
          <Card>
            <div className="mb-2 flex flex-wrap justify-between gap-2">
              <h2 className="text-xl font-bold">Waiting ({data.waiting.length})</h2>
              <p className="text-muted">About {data.averageMinutes} min each</p>
            </div>
            <ul className="space-y-2">
              <AnimatePresence initial={false} mode="popLayout">
              {data.waiting.map((item) => (
                <motion.li layout key={item.id} initial={{ opacity: 0, scale: 0.8, rotate: 3 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, x: -60, transition: { duration: 0.18 } }}
                  className={`rounded-2xl py-2 pr-2 pl-4 ${item.priority ? "bg-lime" : "bg-paper"}`}>
                  <div className="flex items-center gap-2">
                    <Who item={item} />
                    {!item.priority && <Button kind="plain" disabled={busy} aria-label={`Priority for ${item.label}`} aria-expanded={prioritising === item.id}
                      onClick={() => setPrioritising(prioritising === item.id ? null : item.id)}>Priority</Button>}
                    <Button kind="plain" disabled={busy} aria-label={`Skip ${item.label}`} onClick={() => send({ action: "skip", tokenId: item.id })}>Skip</Button>
                  </div>
                  {prioritising === item.id && (
                    <form onSubmit={(e) => prioritise(e, item.id)} className="mt-3 space-y-3 rounded-2xl bg-card p-4 mr-2 mb-2">
                      <Field name="reason" label={`Why should ${item.label} go first?`} list="reasons" required minLength={3} maxLength={120} autoFocus autoComplete="off"
                        hint="Saved in the activity log with your name." />
                      <Button type="submit" disabled={busy}>Move ahead</Button>
                    </form>
                  )}
                </motion.li>
              ))}
              </AnimatePresence>
              {!data.waiting.length && <li className="py-3 text-muted">The queue is empty.</li>}
            </ul>
            <datalist id="reasons">{REASONS.map((r) => <option key={r} value={r} />)}</datalist>
          </Card>
          {data.skipped.length > 0 && <Card>
            <h2 className="text-xl font-bold">Skipped</h2>
            <ul className="divide-y divide-line">{data.skipped.map((item) => (
              <li key={item.id} className="flex items-center gap-2 py-3"><Who item={item} />
                <Button kind="plain" disabled={busy} onClick={() => send({ action: "recall", tokenId: item.id })}>Recall</Button></li>
            ))}</ul>
          </Card>}
        </div>
        <div className="min-w-0 space-y-4">
          <Card>
            <form onSubmit={addWalkIn} className="space-y-3">
              <h2 className="text-xl font-bold">Add a walk-in</h2>
              <Field name="nickname" label="Name" hint="For visitors without a phone. They join the same queue." required maxLength={30} autoComplete="off" />
              <Button type="submit" className="w-full" disabled={busy}>Give a token</Button>
            </form>
          </Card>
          {slip && <TokenSlip slip={slip} counter={[data.name, data.service].filter(Boolean).join(" · ")} onDone={() => setSlip(null)} />}
          <CounterControls data={data} busy={busy} send={send} />
          <DayControls data={data} busy={busy} send={send} />
          <Card className="space-y-3 text-center">
            <h2 className="text-xl font-bold">Scan to join</h2>
            <QrCode path={`/c/${slug}`} className="mx-auto w-48 overflow-hidden rounded-2xl" />
            <a className="block py-1 font-semibold underline decoration-clay decoration-2 underline-offset-4" target="_blank" href={`/c/${slug}`}>Open the join page</a>
            <a className="block py-1 font-semibold underline decoration-clay decoration-2 underline-offset-4" target="_blank" href={`/c/${slug}/display`}>Open the waiting room screen</a>
            <a className="block py-1 font-semibold underline decoration-clay decoration-2 underline-offset-4" target="_blank" href={`/c/${slug}/record`}>Open the public queue record</a>
          </Card>
          {data.me.role === "admin" && <AdminTools slug={slug} />}
          <Card>
            <h2 className="mb-2 text-xl font-bold">Activity log</h2>
            <ul className="max-h-96 space-y-2 overflow-y-auto text-base" tabIndex={0} aria-label="Activity log">{data.log.map((l, i) => (
              <li key={i}><b>{l.label}</b> {VERBS[l.action] ?? l.action}{l.actor !== "visitor" && ` by ${l.actor}`}{l.reason && <>: <i>{l.reason}</i></>}
                <span className="text-muted"> · {new Date(l.created_at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" })}</span></li>
            ))}</ul>
          </Card>
        </div>
      </div>
    </Shell>
  );
}
