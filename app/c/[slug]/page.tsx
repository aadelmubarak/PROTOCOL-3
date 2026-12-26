"use client";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Reveal, Rise, Rolling } from "@/components/motion";
import { SayName } from "@/components/say-name";
import { Scene } from "@/components/scene";
import { Arrow, Button, Field, LangPicker, Logo, PauseNote, Problem, TodayNote } from "@/components/ui";
import { api, problemText, useLang, useLive, useStored } from "@/lib/client";
import type { joinView } from "@/lib/queue";

export default function JoinPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const { data, error: missing } = useLive<Awaited<ReturnType<typeof joinView>>>(`/api/counters/${slug}/public`, 5000);
  const [saved, setSaved] = useStored(`tokentap:token:${slug}`);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function join(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const { secret } = await api<{ secret: string }>(`/api/counters/${slug}/join`, { nickname: name, lang });
      setSaved(secret);
      router.push(`/t/${secret}`);
    } catch (err) { setError(err); setBusy(false); }
  }

  return (
    <div className="meadow flex flex-1 justify-center">
    <div className="relative isolate flex min-h-svh w-full max-w-lg flex-col overflow-hidden bg-[#c3c643]">
      <Scene ahead={data?.waiting ?? 6} label={t.you} view="600 120 560 800" className="absolute inset-x-0 top-0 -z-10 h-[66svh]" />
      <header className="flex flex-wrap items-center justify-between gap-3 p-4"><Logo light /><LangPicker lang={lang} onChange={setLang} label={t.language} /></header>
      <main className="flex flex-1 flex-col justify-between">
        {missing?.status === 404 ? <div className="p-4"><Problem>{t.notFound}</Problem></div> : !data ? <p className="p-5 text-white">{t.loading}</p> : <>
          <div className="px-5 pb-[38svh] text-white">
            <h1 className="text-5xl leading-none font-semibold"><Reveal text={data.name} /></h1>
            <p className="mt-2 text-xl">{data.service}</p>
          </div>
          <Rise className="m-2 space-y-5 rounded-[2rem] bg-paper p-5" delay={0.15}>
            <dl className="flex items-end justify-between gap-4">
              <div><dt className="text-muted">{t.nowServing}</dt><dd className="text-4xl leading-none font-bold"><Rolling value={data.serving ?? t.nobody} /></dd></div>
              <div className="text-right"><dt className="text-muted">{t.waitingNow}</dt><dd className="text-4xl leading-none font-bold"><Rolling value={data.waiting} /></dd></div>
            </dl>
            {data.pause && <PauseNote pause={data.pause} t={t} />}
            {data.open && !saved && data.high > 0 && <p className="text-lg font-semibold">{t.range.replace("{a}", String(data.low)).replace("{b}", String(data.high))}</p>}
            {data.open && !saved && <TodayNote today={data.today} closes={data.closes} t={t} />}
            {saved && !busy ? (
              <div className="space-y-3">
                <p className="text-xl font-semibold">{t.haveToken}</p>
                <Button className="w-full text-lg" onClick={() => router.push(`/t/${saved}`)}>{t.openToken} <Arrow /></Button>
                <Button kind="plain" className="w-full" onClick={() => setSaved(null)}>{t.newToken}</Button>
              </div>
            ) : !data.open ? <p role="status" className="text-xl font-semibold">{t.closed}</p> : (
              <form onSubmit={join} className="space-y-4">
                <Field name="nickname" label={t.nickname} hint={t.nicknameHint} required maxLength={30} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
                <SayName key={lang} slug={slug} lang={lang} onName={setName} />
                <Problem>{problemText(t, error)}</Problem>
                <Button type="submit" className="w-full text-lg" disabled={busy}>{t.getToken} <Arrow /></Button>
              </form>
            )}
          </Rise>
        </>}
      </main>
    </div>
    </div>
  );
}
