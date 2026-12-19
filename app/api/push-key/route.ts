import { connection } from "next/server";
import { handle } from "@/lib/http";

export const GET = () => handle(async () => {
  await connection(); // read the key at request time, not at build time
  return { key: process.env.VAPID_PUBLIC_KEY ?? null };
});
