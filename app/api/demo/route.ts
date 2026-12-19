import { login, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { handle } from "@/lib/http";
import { createDemo } from "@/lib/setup";

export const POST = () => handle(async () => {
  const demo = await createDemo(await db());
  await startSession(await login(await db(), demo.slug, demo.name, demo.passcode));
  return demo;
});
