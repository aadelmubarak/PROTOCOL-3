import { z } from "zod";
import { login, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import type { SlugContext } from "@/lib/guard";
import { handle, nickname } from "@/lib/http";

export const POST = (req: Request, ctx: SlugContext) => handle(async () => {
  const input = z.object({ name: nickname, passcode: z.string().max(64) }).parse(await req.json());
  const { slug } = await ctx.params;
  await startSession(await login(await db(), slug, input.name, input.passcode));
});
