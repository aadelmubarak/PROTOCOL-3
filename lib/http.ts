import { NextResponse } from "next/server";
import { z } from "zod";
import { LANGS, type Lang } from "./i18n";

/** Known errors, raised here or inside the SQL functions, with safe messages. */
const ERRORS: Record<string, [number, string]> = {
  NOT_FOUND: [404, "We could not find that."],
  UNAUTHORIZED: [401, "Please log in."],
  FORBIDDEN: [403, "Only the counter admin can do this."],
  BAD_LOGIN: [401, "Wrong name or passcode."],
  LOCKED: [429, "Too many wrong tries. Wait 5 minutes."],
  COUNTER_BUSY: [409, "Serve or skip the current visitor first."],
  QUEUE_EMPTY: [409, "Nobody is waiting."],
  JOIN_CLOSED: [409, "New tokens are closed for now. Please ask the staff."],
  NOBODY_BEHIND: [409, "Nobody is behind you, so there is nobody to let go first."],
  TOO_MANY_ASKS: [429, "You have used all the voice questions for this token. The page still updates by itself."],
  TOO_MANY_NAMES: [429, "Too many people are using voice right now. Please type your name or ask the staff."],
  TOO_LONG: [413, "That recording is too long."],
  REASON_REQUIRED: [400, "Write a reason for the priority."],
  INVALID_ACTION: [409, "That token has already changed. Check the list again."],
  TOO_MANY_JOINS: [429, "Too many people joined at once. Try again in a minute."],
  NAME_TAKEN: [409, "That staff name is already used."],
};

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function handle(work: () => Promise<unknown>) {
  try {
    const result = await work();
    return result instanceof Response ? result : json(result ?? { ok: true });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      return json({ error: "Please check what you entered." }, 400);
    }
    const message = error instanceof Error ? error.message : "";
    const code = Object.keys(ERRORS).find((c) => message === c || message.startsWith(c));
    if (code) return json({ error: ERRORS[code][1], code }, ERRORS[code][0]);
    console.error(error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}

const MAX_BYTES = 1_000_000; // far above the few seconds the pages record
export async function readRecording(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) throw new Error("TOO_LONG");
  const recording = await req.arrayBuffer();
  if (recording.byteLength > MAX_BYTES) throw new Error("TOO_LONG");
  return recording;
}

export const nickname = z.string().trim().min(1).max(30);
export const passcode = z.string().min(6).max(64);
export const lang = z.enum(Object.keys(LANGS) as [Lang, ...Lang[]]);
