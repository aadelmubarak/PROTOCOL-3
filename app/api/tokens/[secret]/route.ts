import { z } from "zod";
import { db } from "@/lib/db";
import { handle, lang } from "@/lib/http";
import { savePush, visitorLeave, visitorView } from "@/lib/queue";

type Context = { params: Promise<{ secret: string }> };

/** Only real browser push services, so the server can't be told to call arbitrary URLs. */
const PUSH_HOSTS = /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const endpoint = z.url({ protocol: /^https$/ }).max(1000).refine((u) => PUSH_HOSTS.test(new URL(u).hostname));

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("leave") }),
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
  if (input.action === "leave") await visitorLeave(await db(), secret);
  else await savePush(await db(), secret, input.subscription, input.lang);
});
