import { after } from "next/server";
import { z } from "zod";
import { requireStaff, type SlugContext } from "@/lib/guard";
import { handle, nickname } from "@/lib/http";
import { sendPushes } from "@/lib/push";
import { act, addWalkIn, answerHelp, duePushes, pause, PAUSE_REASONS, setClosing, setDayOver, setJoining, staffView } from "@/lib/queue";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("call_next") }),
  z.object({ action: z.enum(["serve", "skip", "recall"]), tokenId: z.uuid() }),
  z.object({ action: z.literal("priority"), tokenId: z.uuid(), reason: z.string().trim().max(120) }),
  z.object({ action: z.literal("walkin"), nickname }),
  z.object({ action: z.literal("pause"), minutes: z.number().int().min(0).max(60), reason: z.enum(PAUSE_REASONS) }),
  z.object({ action: z.literal("joining"), open: z.boolean() }),
  z.object({ action: z.literal("closing"), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable() }),
  z.object({ action: z.literal("day_over"), over: z.boolean() }),
  z.object({ action: z.literal("help"), tokenId: z.uuid(), done: z.boolean() }),
]);

export const GET = (_req: Request, ctx: SlugContext) => handle(async () => {
  const { database, counter, session } = await requireStaff(ctx);
  return { ...(await staffView(database, counter)), me: { name: session.name, role: session.role } };
});

export const POST = (req: Request, ctx: SlugContext) => handle(async () => {
  const { database, counter, session } = await requireStaff(ctx);
  const input = body.parse(await req.json());
  if (input.action === "walkin") {
    return addWalkIn(database, counter, input.nickname, session.name);
  }
  if (input.action === "pause") return pause(database, counter.id, input.minutes, input.reason, session.name);
  if (input.action === "joining") return setJoining(database, counter.id, input.open, session.name);
  if (input.action === "closing") return setClosing(database, counter.id, input.time);
  if (input.action === "day_over") return setDayOver(database, counter.id, input.over, session.name);
  if (input.action === "help") return answerHelp(database, counter.id, input.tokenId, input.done, session.name);
  const id = await act(database, counter.id, input.action,
    "tokenId" in input ? input.tokenId : null, "reason" in input ? input.reason : null, session.name);
  const called = input.action === "call_next" || input.action === "recall" ? id : null;
  after(async () => sendPushes(await duePushes(database, counter, called)));
});
