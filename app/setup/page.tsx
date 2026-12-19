"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Reveal } from "@/components/motion";
import { Arrow, Button, Field, Problem, Shell } from "@/components/ui";
import { api } from "@/lib/client";

export default function Setup() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const { slug } = await api<{ slug: string }>("/api/counters", Object.fromEntries(new FormData(e.currentTarget)));
      router.push(`/c/${slug}/staff`);
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <Shell>
      <h1 className="text-4xl font-semibold"><Reveal text="Set up a counter" /></h1>
        <form onSubmit={submit} className="space-y-4">
          <Field name="name" label="Place name" required minLength={2} maxLength={60} placeholder="City Clinic" />
          <Field name="service" label="Service (optional)" maxLength={60} placeholder="General OPD" />
          <Field name="minutes" label="Usual minutes per visitor" type="number" inputMode="numeric" required min={1} max={120} defaultValue={5}
            hint="Used until people are served. After that we use the real average." />
          <Field name="adminName" label="Your name" required maxLength={30} autoComplete="username" />
          <Field name="passcode" label="Create a passcode" type="password" required minLength={6} maxLength={64} autoComplete="new-password"
            hint="At least 6 characters. You need it to log in as staff." />
          <Problem>{error}</Problem>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Creating…" : "Create counter"} <Arrow /></Button>
        </form>
    </Shell>
  );
}
