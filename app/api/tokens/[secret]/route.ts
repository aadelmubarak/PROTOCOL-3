import { after } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { handle, lang } from "@/lib/http";
import { sendPushes } from "@/lib/push";
import { askHelp, duePushes, savePush, setTravel, visitorLater, visitorLeave, visitorView } from "@/lib/queue";

type Context = { params: Promise<{ secret: string }> };

/** Only real browser push services, so the server can't be told to call arbitrary URLs. */
const PUSH_HOSTS = /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const endpoint = z.url({ protocol: /^https$/ }).max(1000).refine((u) => PUSH_HOSTS.test(new URL(u).hostname));

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("leave") }),
  z.object({ action: z.literal("later") }),
  z.object({ action: z.literal("help"), needed: z.boolean() }),
  z.object({ action: z.literal("travel"), minutes: z.number().int().min(0).max(60) }),
  z.object({
    action: z.literal("subscribe"), lang,
    subscription: z.object({ endpoint, keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) }),
  }),
]);

export const GET = (_req: Request, ctx: Context) => handle(async () => {
  const view = await visitorView(await db(), (await ctx.params).secret);
  if (!view) throw new Error("NOT_FOUND");
  return view;
});

export const POST = (req: Request, ctx: Context) => handle(async () => {
  const { secret } = await ctx.params;
  const input = body.parse(await req.json());
  const database = await db();
  if (input.action === "leave") await visitorLeave(database, secret);
  else if (input.action === "help") await askHelp(database, secret, input.needed);
  else if (input.action === "travel") await setTravel(database, secret, input.minutes);
  else if (input.action === "later") {
    const counter = await visitorLater(database, secret);
    after(async () => sendPushes(await duePushes(database, counter, null))); // those who moved up may now be near
  }
  else await savePush(database, secret, input.subscription, input.lang);
});
