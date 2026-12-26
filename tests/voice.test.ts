import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { memoryDb, type Db } from "@/lib/db";
import { dict, errorText, LANGS, spoken, type Lang } from "@/lib/i18n";
import { createDemo } from "@/lib/setup";
import { getCounter, nameToCall, publicView } from "@/lib/queue";
import { speech } from "@/lib/voice";

let db: Db;
beforeAll(async () => { db = await memoryDb(); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("asks Sarvam once per sentence, then uses the saved clip", async () => {
  vi.stubEnv("SARVAM_API_KEY", "test");
  const call = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json({ audios: [Buffer.from("sound").toString("base64")] }));
  vi.stubGlobal("fetch", call);
  expect((await speech(db, "te", "A-08", "Asha"))?.toString()).toBe("sound");
  expect((await speech(db, "te", "A-08", "Asha"))?.toString()).toBe("sound");
  expect(call).toHaveBeenCalledTimes(1);
  expect(JSON.parse(String(call.mock.calls[0][1].body))).toMatchObject({ language_code: "te-IN", text: expect.stringContaining("A 8, Asha") });
});

it("gives nothing, without failing, when the voice is unavailable", async () => {
  vi.stubEnv("SARVAM_API_KEY", "");
  expect(await speech(db, "hi", "A-09", "Ravi")).toBeNull();
  vi.stubEnv("SARVAM_API_KEY", "bad");
  vi.stubGlobal("fetch", async () => new Response("{}", { status: 403 }));
  expect(await speech(db, "hi", "A-09", "Ravi")).toBeNull();
});

it("says the name with the token, and copes with odd names", () => {
  expect(spoken("en", "A-08", "Aadel Mubarak")).toBe("Token A 8, Aadel Mubarak, please come to the counter.");
  expect(spoken("en", "A-08", "😀 <b>$&")).toBe("Token A 8, b, please come to the counter.");
  expect(spoken("en", "A-08", "😀")).toBe("Token A 8, please come to the counter.");
  for (const l of ["hi", "te", "ta", "ml"] as const) expect(spoken(l, "A-08", "दीपिका")).toContain("A 8, दीपिका");
});

it("gives names only to the voice, never to the public screen data", async () => {
  const counter = (await getCounter(db, (await createDemo(db)).slug))!;
  expect(await nameToCall(db, counter, "A-08")).toEqual({ nickname: "Aadel Mubarak", called: true });
  expect(await nameToCall(db, counter, "A-09")).toEqual({ nickname: "Deepshika Kamal", called: false });
  expect(await nameToCall(db, counter, "A-13")).toBeNull();
  expect(JSON.stringify(await publicView(db, counter))).not.toContain("Aadel");
});

it("deletes clips after a day, because they contain a name", async () => {
  await db.query("insert into voice_clips (id, audio, created_at) values ('old', 'x', now() - interval '2 days')");
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("fetch", async () => Response.json({ audios: ["c291bmQ="] }));
  await speech(db, "en", "A-10", "Ravi");
  expect(await db.query("select id from voice_clips where id = 'old'")).toHaveLength(0);
});

it("explains every known error in the chosen language only", () => {
  const codes = ["JOIN_CLOSED", "NOT_FOUND", "NOBODY_BEHIND", "TOO_LONG", "TOO_MANY_JOINS", "TOO_MANY_NAMES", "TOO_MANY_ASKS", "SOMETHING_NEW", ""];
  for (const l of Object.keys(LANGS) as Lang[]) for (const code of codes) {
    expect(errorText(dict[l], code).length).toBeGreaterThan(10);
    if (l !== "en") expect(errorText(dict[l], code)).not.toBe(errorText(dict.en, code));
  }
});
