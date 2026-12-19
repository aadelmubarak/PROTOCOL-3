import { after } from "next/server";
import { z } from "zod";
import { requireStaff, type SlugContext } from "@/lib/guard";
import { handle, nickname } from "@/lib/http";
import { sendPushes } from "@/lib/push";
import { act, addWalkIn, duePushes, staffView } from "@/lib/queue";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("call_next") }),
  z.object({ action: z.enum(["serve", "skip", "recall"]), tokenId: z.uuid() }),
  z.object({ action: z.literal("priority"), tokenId: z.uuid(), reason: z.string().trim().max(120) }),
  z.object({ action: z.literal("walkin"), nickname }),
]);

export const GET = (_req: Request, ctx: SlugContext) => handle(async () => {
  const { database, counter, session } = await requireStaff(ctx);
  return { ...(await staffView(database, counter)), me: { name: session.name, role: session.role } };
});

export const POST = (req: Request, ctx: SlugContext) => handle(async () => {
  const { database, counter, session } = await requireStaff(ctx);
  const input = body.parse(await req.json());
  if (input.action === "walkin") {
    return { label: await addWalkIn(database, counter, input.nickname, session.name) };
  }
  const id = await act(database, counter.id, input.action,
    "tokenId" in input ? input.tokenId : null, "reason" in input ? input.reason : null, session.name);
  const called = input.action === "call_next" || input.action === "recall" ? id : null;
  after(async () => sendPushes(await duePushes(database, counter, called)));
});
