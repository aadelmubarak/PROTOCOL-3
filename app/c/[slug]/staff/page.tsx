"use client";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { QrCode } from "@/components/qr";
import { Arrow, Button, Card, Field, Problem, Shell } from "@/components/ui";
import { api, useLive } from "@/lib/client";
import type { dailySummary, staffView } from "@/lib/queue";

type View = Awaited<ReturnType<typeof staffView>> & { me: { name: string; role: "admin" | "staff" } };
type Item = View["waiting"][number];
const REASONS = ["Clinical priority", "Pregnant", "Elderly", "Disability", "With a small child"];
const VERBS: Record<string, string> = {
  call_next: "called", serve: "served", skip: "skipped", recall: "recalled", priority: "priority", leave: "left",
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
      </p>
    </div>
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
    if (await send({ action: "walkin", nickname: new FormData(form).get("nickname") })) form.reset();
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
      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-4">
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
        <div className="space-y-4">
          <Card>
            <form onSubmit={addWalkIn} className="space-y-3">
              <h2 className="text-xl font-bold">Add a walk-in</h2>
              <Field name="nickname" label="Name" hint="For visitors without a phone. They join the same queue." required maxLength={30} autoComplete="off" />
              <Button type="submit" className="w-full" disabled={busy}>Give a token</Button>
            </form>
          </Card>
          <Card className="space-y-3 text-center">
            <h2 className="text-xl font-bold">Scan to join</h2>
            <QrCode path={`/c/${slug}`} className="mx-auto w-48 overflow-hidden rounded-2xl" />
            <a className="block py-1 font-semibold underline decoration-clay decoration-2 underline-offset-4" target="_blank" href={`/c/${slug}`}>Open the join page</a>
            <a className="block py-1 font-semibold underline decoration-clay decoration-2 underline-offset-4" target="_blank" href={`/c/${slug}/display`}>Open the waiting room screen</a>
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
