import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { memoryDb, type Db } from "@/lib/db";
import { speech } from "@/lib/voice";

let db: Db;
beforeAll(async () => { db = await memoryDb(); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("asks Sarvam once per sentence, then uses the saved clip", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const call = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json({ audios: [Buffer.from("sound").toString("base64")] }));
  vi.stubGlobal("fetch", call);
  expect((await speech(db, "te", "A-08"))?.toString()).toBe("sound");
  expect((await speech(db, "te", "A-08"))?.toString()).toBe("sound");
  expect(call).toHaveBeenCalledTimes(1);
  expect(JSON.parse(String(call.mock.calls[0][1].body))).toMatchObject({ language_code: "te-IN", text: expect.stringContaining("A 8") });
});

it("gives nothing, without failing, when the voice is unavailable", async () => {
  vi.stubEnv("SARVAM_API_KEY", "");
  expect(await speech(db, "hi", "A-09")).toBeNull();
  vi.stubEnv("SARVAM_API_KEY", "bad");
  vi.stubGlobal("fetch", async () => new Response("{}", { status: 403 }));
  expect(await speech(db, "hi", "A-09")).toBeNull();
});
