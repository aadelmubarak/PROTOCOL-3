import * as webpush from "web-push";
import type { PushJob } from "./queue";
import { dict, type Lang } from "./i18n";

/** Sends web pushes. A failed push never blocks the queue: the open page also alerts. */
export async function sendPushes(jobs: PushJob[]) {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!jobs.length || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return;
  webpush.setVapidDetails(VAPID_SUBJECT ?? "https://github.com/aadelmubarak/PROTOCOL-3", VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  const results = await Promise.allSettled(jobs.map((job) => {
    const t = dict[job.lang as Lang] ?? dict.en;
    const body = job.kind === "called" ? t.yourTurn : job.kind === "go" ? t.goNow : t.almostThere;
    return webpush.sendNotification(job.subscription as webpush.PushSubscription,
      JSON.stringify({ title: `${job.label} · TokenTap`, body }), { TTL: 600, urgency: "high" });
  }));
  for (const r of results) if (r.status === "rejected") console.warn("push failed", r.reason?.statusCode ?? "");
}
