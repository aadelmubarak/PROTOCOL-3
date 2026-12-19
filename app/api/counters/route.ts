import { z } from "zod";
import { login, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle, nickname, passcode } from "@/lib/http";
import { createCounter } from "@/lib/setup";

const body = z.object({
  name: z.string().trim().min(2).max(60), service: z.string().trim().max(60).default(""),
  minutes: z.coerce.number().int().min(1).max(120), adminName: nickname, passcode,
});

export const POST = (req: Request) => handle(async () => {
  const input = body.parse(await req.json());
  const slug = await createCounter(await db(), input);
  await startSession(await login(await db(), slug, input.adminName, input.passcode));
  return { slug };
});
