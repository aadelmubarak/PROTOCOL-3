"use client";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TicketArc } from "@/components/arc";
import { QrCode } from "@/components/qr";
import { Button, Logo, Problem } from "@/components/ui";
import { announce, prepareVoice, stopVoice, unlockSound, useLive } from "@/lib/client";
import { dict, LANGS, type Lang } from "@/lib/i18n";
import type { publicView } from "@/lib/queue";

const ALL = Object.keys(LANGS) as Lang[];

export default function DisplayPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, offline } = useLive<Awaited<ReturnType<typeof publicView>>>(`/api/counters/${slug}/public`, 2000);
  const [voice, setVoice] = useState(false);
  const last = useRef("");
  // Browsers load their voices late. Asking now means the Indian languages are ready for the first call.
  useEffect(() => { window.speechSynthesis?.getVoices(); }, []);

  const serving = data?.serving ?? null;
  const call = serving ? `${serving}:${data?.callCount}` : "";
  useEffect(() => {
    if (!voice || !serving || last.current === call) return;
    last.current = call;
    void announce(slug, serving);
  }, [voice, serving, call, slug]);
  const upNext = data?.next[0];
  useEffect(() => { if (voice && upNext) prepareVoice(slug, upNext); }, [voice, upNext, slug]);

  if (error?.status === 404) return <div className="p-8"><Problem>{dict.en.notFound}</Problem></div>;
  return (
    <main className="stage stage-unit flex min-h-svh flex-1 flex-col overflow-hidden text-white">
      <div className="flex flex-wrap items-center justify-between gap-4 p-[calc(var(--s)*2.5)]">
        <div className="flex items-center gap-6"><Logo light /><h1 className="text-[max(1.3rem,calc(var(--s)*2.2))] font-semibold">{data?.name} {data?.service && <span className="font-normal">· {data.service}</span>}</h1></div>
        <Button kind={voice ? "lime" : "ghost"} aria-pressed={voice} onClick={() => { unlockSound(); stopVoice(); last.current = ""; setVoice(!voice); }}>{voice ? dict.en.soundOn : dict.en.startSound}</Button>
      </div>
      {offline && <p role="status" className="text-center text-2xl">{dict.en.reconnecting}</p>}
      {data?.pause ? <div role="status" className="mx-[calc(var(--s)*2.5)] mb-[calc(var(--s)*1.5)] flex flex-wrap justify-center gap-[calc(var(--s)*1.5)] rounded-3xl bg-clay px-[calc(var(--s)*2)] py-[calc(var(--s)*0.8)] text-center text-[max(0.9rem,calc(var(--s)*1.25))] leading-snug text-ink">
        {ALL.map((l) => <p key={l} lang={l} className="grow basis-[calc(var(--s)*14)]"><b className="block">{dict[l].paused.replace("{n}", String(data.pause!.minutes))}</b>{dict[l][data.pause!.reason]}</p>)}
      </div> : <h2 className="flex flex-wrap justify-center gap-x-[calc(var(--s)*2)] px-4 pb-[calc(var(--s)*2)] text-center text-[max(1.2rem,calc(var(--s)*2.4))] leading-tight font-semibold">
        {ALL.map((l) => <span key={l} lang={l}>{dict[l].nowServing}</span>)}
      </h2>}
      <p className="sr-only" role="status">{serving && `${dict.en.nowServing} ${serving}`}</p>
      <div aria-hidden className={`flex flex-1 flex-col justify-center ${data?.pause ? "[zoom:0.8]" : ""}`}>
        {data && <TicketArc serving={serving} next={data.next} recent={data.recent} callCount={data.callCount} />}
      </div>
      <div className="relative z-20 flex flex-wrap items-end justify-between gap-6 p-[calc(var(--s)*2.5)]">
        <div>
          <h2 className="flex gap-4 text-[max(1.1rem,calc(var(--s)*1.9))]">{ALL.map((l) => <span key={l} lang={l}>{dict[l].next}</span>)}</h2>
          <ol className="flex flex-wrap gap-x-[calc(var(--s)*3)] text-[max(2.2rem,calc(var(--s)*5))] leading-tight font-bold">
            {data?.next.map((label, i) => <li key={label} className={i === 0 ? "text-lime" : ""}>{label}</li>)}
            {data?.next.length === 0 && <li>—</li>}
          </ol>
        </div>
        <div className="flex items-center gap-4 rounded-3xl bg-paper p-3 pr-6 text-ink">
          {data?.open === false ? <div className="max-w-[calc(var(--s)*46)] py-1 pl-3 text-[max(0.85rem,calc(var(--s)*1.05))] leading-snug font-semibold">{ALL.map((l) => <p key={l} lang={l}>{dict[l].closed}</p>)}</div> : <>
          <QrCode path={`/c/${slug}`} className="w-[max(6rem,calc(var(--s)*10))] shrink-0 overflow-hidden rounded-2xl" />
          <div className="text-[max(1rem,calc(var(--s)*1.35))] leading-snug">{ALL.map((l) => <p key={l} lang={l} className="font-semibold">{dict[l].scanToJoin}</p>)}<p className="mt-1 text-muted">{dict.en.noPhone}</p></div></>}
        </div>
      </div>
    </main>
  );
}
