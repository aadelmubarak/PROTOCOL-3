"use client";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TicketArc } from "@/components/arc";
import { QrCode } from "@/components/qr";
import { Button, LangPicker, Logo, Problem } from "@/components/ui";
import { announce, prepareVoice, stopVoice, unlockSound, useLang, useLive } from "@/lib/client";
import type { publicView } from "@/lib/queue";

export default function DisplayPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, offline } = useLive<Awaited<ReturnType<typeof publicView>>>(`/api/counters/${slug}/public`, 2000);
  const { lang, setLang, t } = useLang("tokentap:screen-lang");
  const [voice, setVoice] = useState(false);
  const last = useRef("");
  // Browsers load their voices late. Asking now means the Indian languages are ready for the first call.
  useEffect(() => { window.speechSynthesis?.getVoices(); }, []);

  const serving = data?.serving ?? null;
  const call = serving ? `${serving}:${data?.callCount}` : "";
  useEffect(() => {
    if (!voice || !serving || last.current === call) return;
    last.current = call;
    void announce(slug, lang, serving);
  }, [voice, serving, call, slug, lang]);
  const upNext = data?.next[0];
  useEffect(() => { if (voice && upNext) prepareVoice(slug, lang, upNext); }, [voice, upNext, slug, lang]);

  if (error?.status === 404) return <div className="p-8"><Problem>{t.notFound}</Problem></div>;
  return (
    <main className="stage stage-unit flex min-h-svh flex-1 flex-col overflow-hidden text-white">
      <div className="flex flex-wrap items-center justify-between gap-4 p-[calc(var(--s)*2.5)]">
        <div className="flex items-center gap-6"><Logo light /><h1 className="text-[max(1.3rem,calc(var(--s)*2.2))] font-semibold">{data?.name} {data?.service && <span className="font-normal">· {data.service}</span>}</h1></div>
        <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap"><LangPicker lang={lang} label={t.language} onChange={(l) => { stopVoice(); setLang(l); }} /><Button className="shrink-0" kind={voice ? "lime" : "ghost"} aria-pressed={voice} onClick={() => { unlockSound(); stopVoice(); last.current = ""; setVoice(!voice); }}>{voice ? t.soundOn : t.startSound}</Button></div>
      </div>
      {offline && <p role="status" className="text-center text-2xl">{t.reconnecting}</p>}
      {data?.pause ? <div role="status" className="mx-auto mb-[calc(var(--s)*1.5)] rounded-3xl bg-clay px-[calc(var(--s)*3)] py-[calc(var(--s)*0.8)] text-center text-[max(1rem,calc(var(--s)*1.9))] leading-snug text-ink">
        <b className="block">{t.paused.replace("{n}", String(data.pause.minutes))}</b>{t[data.pause.reason]}
      </div> : <h2 className="px-4 pb-[calc(var(--s)*2)] text-center text-[max(1.4rem,calc(var(--s)*3))] leading-tight font-semibold">
        {t.nowServing}
      </h2>}
      <p className="sr-only" role="status">{serving && `${t.nowServing} ${serving}`}</p>
      <div aria-hidden className="flex flex-1 flex-col justify-center">
        {data && <TicketArc serving={serving} next={data.next} recent={data.recent} callCount={data.callCount} />}
      </div>
      <div className="relative z-20 flex flex-wrap items-end justify-between gap-6 p-[calc(var(--s)*2.5)]">
        <div>
          <h2 className="text-[max(1.1rem,calc(var(--s)*1.9))]">{t.next}</h2>
          <ol className="flex flex-wrap gap-x-[calc(var(--s)*3)] text-[max(2.2rem,calc(var(--s)*5))] leading-tight font-bold">
            {data?.next.map((label, i) => <li key={label} className={i === 0 ? "text-lime" : ""}>{label}</li>)}
            {data?.next.length === 0 && <li>—</li>}
          </ol>
        </div>
        <div className="flex items-center gap-4 rounded-3xl bg-paper p-3 pr-6 text-ink">
          {data?.open === false ? <div className="max-w-[calc(var(--s)*40)] py-2 pl-3 text-[max(1rem,calc(var(--s)*1.6))] leading-snug font-semibold">{data.dayOver ? t.a_day_over : t.closed}</div> : <>
          <QrCode path={`/c/${slug}`} className="w-[max(6rem,calc(var(--s)*10))] shrink-0 overflow-hidden rounded-2xl" />
          <div className="max-w-[calc(var(--s)*28)] text-[max(1rem,calc(var(--s)*1.55))] leading-snug"><p className="font-semibold">{t.scanToJoin}</p><p className="mt-1 text-muted">{t.noPhone}</p></div></>}
        </div>
      </div>
    </main>
  );
}
