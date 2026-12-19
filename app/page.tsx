"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Reveal, SPRING } from "@/components/motion";
import { Scene } from "@/components/scene";
import { Arrow, Button, Logo, pill, Problem } from "@/components/ui";
import { api, useStored } from "@/lib/client";

interface Demo { slug: string; name: string; passcode: string; startedAt: number; }
const DEMO_HOURS = 6;
const STOPS = [
  { path: "", title: "Join as a visitor", text: "Get a live token and see how many are ahead.", tone: "bg-lime text-ink", tilt: -2 },
  { path: "/staff", title: "Staff console", text: "Call, skip, give priority, add a walk-in.", tone: "bg-ink text-paper", tilt: 1.5 },
  { path: "/display", title: "Waiting room screen", text: "Shows and speaks each token.", tone: "bg-card text-ink", tilt: -1 },
];

export default function Home() {
  // Remembered, so coming back to this page opens the same clinic as the tabs already open.
  const [stored, setStored] = useStored("tokentap:demo");
  const [open, setOpen] = useState(false);
  const demo = open && stored ? (JSON.parse(stored) as Demo) : null;
  const [showPasscode, setShowPasscode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startDemo(fresh: boolean) {
    const saved = stored ? (JSON.parse(stored) as Demo) : null;
    if (!fresh && saved && Date.now() - saved.startedAt < DEMO_HOURS * 3_600_000) return setOpen(true);
    setBusy(true); setError("");
    try {
      const made = await api<Omit<Demo, "startedAt">>("/api/demo", {});
      setStored(JSON.stringify({ ...made, startedAt: Date.now() }));
      setShowPasscode(false);
      setOpen(true);
    }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  return (
    <div className="relative isolate flex min-h-svh flex-1 flex-col overflow-hidden">
      <Scene ahead={6} label="A-14" view="0 -160 1600 1160" className={`absolute inset-0 -z-10 transition duration-700 ${demo ? "scale-110 blur-xl" : ""}`} />
      <header className="flex items-center justify-between p-5 sm:px-8">
        <Logo light />
        <Link href="/setup" className={pill("ghost")}>Set up a counter</Link>
      </header>
      <AnimatePresence mode="wait">
        {!demo ? (
          <motion.main key="hero" exit={{ opacity: 0, y: -20, transition: { duration: 0.25 } }} className="flex w-full flex-col items-center px-5 pt-[4svh] text-center text-white lg:items-start lg:px-[6vw] lg:pt-[7svh] lg:text-left">
            <h1 className="max-w-[8.6em] text-[clamp(2.9rem,7.4vw,5.4rem)] leading-[0.98] font-semibold"><Reveal text="Wait your turn, not in a line." delay={250} /></h1>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 1 }} className="mt-5 flex flex-col items-center gap-5 lg:items-start">
              <p className="max-w-md text-xl leading-snug">Scan a code, get a live token, and go sit in the shade. We alert you when it is nearly your turn.</p>
              <Button kind="lime" className="text-lg" disabled={busy} onClick={() => startDemo(false)}>{busy ? "Opening the clinic…" : "Try the live demo"} <Arrow dark /></Button>
              <Problem>{error}</Problem>
            </motion.div>
          </motion.main>
        ) : (
          <motion.main key="board" initial={{ y: "60vh", opacity: 0.6 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 90, damping: 19 }}
            className="mx-3 mt-2 mb-3 flex flex-1 flex-col rounded-[2rem] bg-paper p-6 sm:mx-auto sm:mb-8 sm:w-[min(60rem,92vw)] sm:p-10">
            <h1 className="text-4xl font-semibold sm:text-5xl"><Reveal text="Your demo clinic is open" delay={350} /></h1>
            <p className="mt-2 text-lg text-muted">Open each one in its own tab and watch them move together.</p>
            <ol className="mt-7 grid flex-1 content-start gap-4 sm:grid-cols-3">
              {STOPS.map((stop, i) => (
                <motion.li key={stop.path} initial={{ opacity: 0, y: 50, scale: 0.7, rotate: stop.tilt * 5 }} animate={{ opacity: 1, y: 0, scale: 1, rotate: stop.tilt }}
                  whileHover={{ rotate: 0, y: -6 }} transition={{ type: "spring", stiffness: 200, damping: 17, delay: 0.45 + i * 0.13 }}>
                  <a target="_blank" href={`/c/${demo.slug}${stop.path}`} className={`flex h-full min-h-36 flex-col justify-between gap-6 rounded-3xl p-5 sm:min-h-60 ${stop.tone}`}>
                    <span className="text-2xl leading-tight font-semibold">{stop.title}</span>
                    <span className="flex items-end justify-between gap-3 pr-3 text-lg leading-snug">{stop.text}<Arrow dark={i === 0} /></span>
                  </a>
                </motion.li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted">
              <p className="max-w-xl"><b className="text-ink">Sample clinic only.</b> You are already logged in as staff. To try it on another device, use the name <b className="text-ink">{demo.name}</b> and this clinic&apos;s temporary passcode. Real counters never show their passcode.</p>
              <Button kind="plain" aria-expanded={showPasscode} onClick={() => setShowPasscode(!showPasscode)}>{showPasscode ? "Hide passcode" : "Show passcode"}</Button>
              {showPasscode && <b role="status" className="text-xl tracking-wider text-ink">{demo.passcode}</b>}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button kind="plain" disabled={busy} onClick={() => startDemo(true)}>{busy ? "Opening a new clinic…" : "Start again with a new clinic"}</Button>
              <p className="text-muted">A new clinic has its own queue. Close the old tabs first.</p>
            </div>
            <Problem>{error}</Problem>
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  );
}
