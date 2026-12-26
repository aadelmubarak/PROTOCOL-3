"use client";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AskToken } from "@/components/ask";
import { HelpCall } from "@/components/help";
import { Rise, Rolling, SPRING } from "@/components/motion";
import { MyQuestions, questionText, useQuestions } from "@/components/questions";
import { Scene } from "@/components/scene";
import { Arrow, Button, LangPicker, Logo, PauseNote, Problem, Shell, TodayNote } from "@/components/ui";
import { api, chime, problemText, unlockSound, useLang, useLive, useStored } from "@/lib/client";
import type { Lang } from "@/lib/i18n";
import type { visitorView } from "@/lib/queue";

type View = NonNullable<Awaited<ReturnType<typeof visitorView>>>;

async function subscribe(secret: string, lang: string) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
  const { key } = await api<{ key: string | null }>("/api/push-key");
  if (!key) return;
  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await (await caches.open("tokentap")).put("/my-token", new Response(`/t/${secret}`));
  await api(`/api/tokens/${secret}`, { action: "subscribe", subscription: subscription.toJSON(), lang });
}

export default function TokenPage() {
  const { secret } = useParams<{ secret: string }>();
  const { lang, setLang, t, chosen } = useLang();
  const { data, error, offline, refresh } = useLive<View>(`/api/tokens/${secret}`);
  const [alerts, setAlerts] = useState<"off" | "on" | "blocked">("off");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<unknown>(null);
  const [, setSaved] = useStored(`tokentap:token:${data?.slug ?? ""}`);
  const { questions } = useQuestions(secret);
  const [witness, setWitness] = useStored(`tokentap:record:${data?.slug ?? ""}`);
  const announced = useRef("");

  // Keep the newest record code seen when this token first opened. The record page checks against it later.
  const seal = data?.record.id ? `${data.label}|${data.record.id}|${data.record.hash}` : null;
  useEffect(() => { if (seal && data && witness?.split("|")[0] !== data.label) setWitness(seal); }, [seal, data, witness, setWitness]);

  // Alert once at three ahead, and again each time staff call this token.
  const stage = !data ? "" : data.status === "called" ? `called-${data.callCount}` : data.near ? "near" : data.goNow ? "go" : "";
  useEffect(() => {
    if (!stage || announced.current === stage) return;
    announced.current = stage;
    chime();
    navigator.vibrate?.([300, 150, 300]);
  }, [stage]);

  // A finished token should not block the visitor from joining again.
  const finished = data?.status === "served" || data?.status === "left";
  useEffect(() => { if (finished) setSaved(null); }, [finished, setSaved]);

  async function turnOnAlerts() {
    unlockSound();
    try {
      const allowed = "Notification" in window && (await Notification.requestPermission()) === "granted";
      if (allowed) await subscribe(secret, lang);
      setAlerts(allowed ? "on" : "blocked");
    } catch { setAlerts("blocked"); }
  }

  /** Alerts that are already on switch language too. */
  function changeLang(next: Lang) {
    setLang(next);
    void navigator.serviceWorker?.getRegistration().then((r) => r?.pushManager.getSubscription())
      .then((on) => (on ? subscribe(secret, next) : undefined)).catch(() => {});
  }

  async function leave() {
    if (!window.confirm(t.leaveConfirm)) return;
    await api(`/api/tokens/${secret}`, { action: "leave" }).catch(() => {});
    await refresh();
  }

  async function travel(minutes: number) {
    setBusy(true); setProblem(null);
    await api(`/api/tokens/${secret}`, { action: "travel", minutes }).catch(setProblem);
    await refresh();
    setBusy(false);
  }

  async function later() {
    if (!window.confirm(t.laterConfirm)) return;
    setBusy(true); setProblem(null);
    await api(`/api/tokens/${secret}`, { action: "later" }).catch(setProblem);
    await refresh();
    setBusy(false);
  }

  if (error?.status === 404) return <Shell><Problem>{t.notFound}</Problem></Shell>;
  if (!data) return <Shell><p>{offline ? t.reconnecting : t.loading}</p></Shell>;

  const message = data.status === "called" ? t.yourTurn : data.status !== "waiting" ? t[data.status]
    : data.near ? (data.ahead === 0 ? t.youAreNext : t.almostThere) : data.goNow ? t.goNow : "";

  const called = data.status === "called";
  const picker = <LangPicker lang={lang} onChange={changeLang} label={t.language} />;

  return (
    <div className="meadow flex flex-1 justify-center">
    <div className="relative isolate flex min-h-svh w-full max-w-lg flex-col overflow-hidden bg-paper">
      <Scene ahead={called || finished ? 0 : data.ahead} label={data.label} view="500 270 700 670" className="absolute inset-x-0 top-0 -z-20 h-[max(44svh,min(96vw,27rem))]" />
      {/* When the token is called, the colour of its tag fills the whole screen. */}
      <AnimatePresence>
        {called && <motion.div key={data.callCount} className="absolute inset-0 -z-10 bg-lime" initial={{ clipPath: "circle(0% at 50% 45%)" }} animate={{ clipPath: "circle(150% at 50% 45%)" }}
          exit={{ opacity: 0 }} transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1], delay: 0.35 }} />}
      </AnimatePresence>
      <header className="flex flex-wrap items-center justify-between gap-3 p-4"><Logo light={!called} />{picker}</header>
      {offline && <p role="status" className="mx-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-lime-soft px-4 py-3 font-semibold">{t.reconnecting}</p>}
      <main className={`flex flex-1 flex-col px-2 pb-2 ${called ? "justify-center" : "pt-[max(28svh,min(58vw,19rem))]"}`}>
        <motion.div layout initial={{ y: -90, clipPath: "inset(100% 0 0 0)" }} animate={{ y: 0, clipPath: "inset(0% 0 0 0)" }} transition={{ ...SPRING, stiffness: 90 }}>
          <div className={`ticket mx-auto rounded-[2rem] px-6 text-center [--n:13px] [--at:71%] ${called ? "bg-ink py-10 text-lime" : "bg-card py-5"}`}>
            <p className={called ? "text-paper" : "text-muted"}>{t.yourToken} · {data.nickname}</p>
            <h1 className={`leading-[0.95] font-bold tracking-tight transition-[font-size] duration-500 ${called ? "text-[8.5rem]" : "text-[6.5rem]"}`}>{data.label}</h1>
            <p className={`border-t-2 border-dashed pt-3 text-lg ${called ? "border-paper/30 text-paper" : "border-line"}`}>{data.counterName}{data.service && ` · ${data.service}`}</p>
          </div>
        </motion.div>
        <p aria-live="assertive" className={message ? `mt-2 rounded-3xl px-5 py-4 text-center text-2xl leading-snug font-semibold ${called ? "text-ink" : "bg-lime"}` : "sr-only"}>{message}</p>
        {called && <div className="mx-2 space-y-3">
          {questions.length > 0 && <section className="rounded-3xl bg-paper p-4 text-lg"><h2 className="font-bold">{t.qTitle}</h2><ul className="list-disc space-y-1 pl-5">{questions.map((q) => <li key={q} className="break-words">{questionText(t, q)}</li>)}</ul></section>}
          <HelpCall secret={secret} help={data.help} t={t} onChange={refresh} />
        </div>}
        {!called && <Rise className="mt-2 flex-1 space-y-4 rounded-[2rem] bg-card p-5" delay={0.2}>
          {data.status === "waiting" && data.dayOver && <p role="status" className="rounded-2xl bg-clay px-4 py-3 text-lg leading-snug font-semibold">{t.dayOver}</p>}
          {data.status === "waiting" && !data.dayOver && <>
            {data.pause && <PauseNote pause={data.pause} t={t} />}
            <div className="flex items-end justify-between gap-4">
              <p><Rolling value={data.ahead} className="text-7xl leading-[0.85] font-bold" /><span className="block text-lg text-muted">{t.peopleAhead}</span></p>
              <p className="text-right text-3xl leading-tight font-semibold">{t.aboutMin.replace("{n}", String(data.waitMinutes))}
                {data.high > 0 && <span className="block text-lg font-normal">{t.range.replace("{a}", String(data.low)).replace("{b}", String(data.high))}</span>}</p>
            </div>
            <TodayNote today={data.today} closes={data.closes} t={t} />
            <HelpCall secret={secret} help={data.help} t={t} onChange={refresh} />
            <p className="leading-snug text-muted">{data.score && `${t.score.replace("{n}", String(data.score.right)).replace("{m}", String(data.score.of))}. `}{t.estimateNote}</p>
            <AskToken key={lang} secret={secret} lang={lang} chosen={chosen} now={`${data.ahead}:${data.waitMinutes}:${data.serving}`} />
            {!data.near && <fieldset className="space-y-2" disabled={busy}>
              <legend className="mb-2 font-semibold">{t.farTitle}</legend>
              <div className="grid grid-cols-4 gap-2">{[0, 5, 10, 20].map((m) => (
                <Button key={m} kind={data.travel === m ? "primary" : "plain"} aria-pressed={data.travel === m} className="!px-1 text-base leading-tight" onClick={() => travel(m)}>{m ? t.minAway.replace("{n}", String(m)) : t.here}</Button>))}</div>
              {data.travel > 0 && !data.goNow && <p role="status" className="rounded-2xl bg-lime-soft px-4 py-3 font-semibold">{t.goIn.replace("{n}", String(Math.max(1, data.waitMinutes - data.travel - 2)))}</p>}
            </fieldset>}
            <MyQuestions secret={secret} t={t} />
            {alerts === "off" && <div className="space-y-2">
              <Button className="w-full text-lg" onClick={turnOnAlerts}>{t.turnOnAlerts} <Arrow /></Button>
              <p className="text-center text-muted">{t.alertAt}</p>
            </div>}
            {alerts === "on" && <p role="status" className="rounded-2xl bg-lime-soft px-4 py-3 font-semibold">{t.alertOn}. {t.alertAt}.</p>}
            {alerts === "blocked" && <p role="status" className="rounded-2xl bg-paper px-4 py-3">{t.alertBlocked}</p>}
          </>}
          {!finished && !data.dayOver && <p className="flex items-center justify-between text-lg">{t.nowServing} <Rolling value={data.serving ?? t.nobody} className="text-2xl font-bold" /></p>}
          {!finished && <a href={`/c/${data.slug}/record`} className="block rounded-2xl bg-paper px-4 py-3 leading-snug"><span className="font-semibold underline decoration-clay decoration-2 underline-offset-4">{t.recLink}</span><span className="mt-1 block text-muted">{t.recPriority.replace("{n}", String(data.record.priorities))}</span></a>}
          {data.status === "skipped" && <HelpCall secret={secret} help={data.help} t={t} onChange={refresh} />}
          {(data.status === "waiting" || data.status === "skipped") && <>
            {data.canWait && !data.dayOver && <div className="space-y-2">
              <Button kind="plain" className="w-full" disabled={busy} onClick={later}>{t.later}</Button>
              <p className="text-center leading-snug text-muted">{t.laterHint}</p>
            </div>}
            <Problem>{problemText(t, problem)}</Problem>
            <p className="leading-snug text-muted">{t.keepLink}</p>
            <Button kind="danger" className="w-full" onClick={leave}>{t.leave}</Button>
          </>}
        </Rise>}
      </main>
    </div>
    </div>
  );
}
