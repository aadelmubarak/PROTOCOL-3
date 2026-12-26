"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LangPicker, Problem, Shell } from "@/components/ui";
import { useLang, useLive, useStored } from "@/lib/client";
import { tokenLabel } from "@/lib/estimate";
import type { Dict } from "@/lib/i18n";
import type { publicRecord } from "@/lib/queue";
import { unchanged } from "@/lib/record";

type View = Awaited<ReturnType<typeof publicRecord>>;

/** What happened in this queue, in order. The phone that joined checks it against the code it saved. */
export default function RecordPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, setLang, t } = useLang();
  const [saved] = useStored(`tokentap:record:${slug}`);
  const [mine, id, hash] = saved?.split("|") ?? [];
  const { data, error } = useLive<View>(`/api/counters/${slug}/record${id ? `?from=${id}` : ""}`, 5000);
  const [checked, setChecked] = useState<{ data: View; ok: boolean } | null>(null);

  useEffect(() => {
    if (data && id) void unchanged(data.entries, { id, hash }).then((ok) => setChecked({ data, ok }));
  }, [data, id, hash]);

  if (error?.status === 404) return <Shell><Problem>{t.notFound}</Problem></Shell>;
  return (
    <Shell right={<LangPicker lang={lang} onChange={setLang} label={t.language} />}>
      <h1 className="text-4xl leading-tight font-semibold">{t.recTitle}</h1>
      <p className="text-lg leading-snug">{data?.name}<span className="block text-muted">{t.recIntro}</span></p>
      {!id ? <p className="rounded-2xl bg-card px-4 py-3 leading-snug">{t.recNew}</p>
        : checked && (checked.ok ? <p role="status" className="rounded-2xl bg-lime px-4 py-3 text-lg leading-snug font-semibold">{t.recOk}</p> : <Problem>{t.recBad}</Problem>)}
      {!data ? <p>{t.loading}</p> : <ol className="space-y-1.5">{data.entries.toReversed().map((e) => {
        const label = e.number === null ? t.recCounter : tokenLabel(data.prefix, e.number);
        return (
          <li key={e.id} className={`flex items-baseline gap-3 rounded-2xl px-4 py-2.5 ${e.action === "priority" ? "bg-clay" : label === mine ? "bg-lime-soft" : "bg-card"}`}>
            <b className="shrink-0 text-lg">{label}</b>
            <span className="min-w-0 grow leading-snug [overflow-wrap:anywhere]">{t[`a_${e.action.replace(":", "")}` as keyof Dict] ?? e.action}</span>
            <time className="shrink-0 text-base text-muted">{new Date(Number(e.ms)).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" })}</time>
          </li>);
      })}</ol>}
      <p className="leading-snug text-muted">{t.recLimit}</p>
    </Shell>
  );
}
