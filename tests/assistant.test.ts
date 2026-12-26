import { beforeAll, describe, expect, it } from "vitest";
import { answer, spokenName, understand } from "@/lib/assistant";
import { memoryDb, type Db } from "@/lib/db";
import * as q from "@/lib/queue";
import { createDemo } from "@/lib/setup";

let db: Db;
let counter: q.Counter;
let secret: string;
beforeAll(async () => {
  db = await memoryDb();
  counter = (await q.getCounter(db, (await createDemo(db)).slug))!;
  secret = (await q.join(db, counter, "Judge", "en")).secret; // A-14, 6 ahead, 18 min
});
const view = async () => (await q.visitorView(db, secret))!;

describe("questions by voice", () => {
  it("understands the same question in five languages", () => {
    const cases: [string, string[]][] = [
      ["status", ["How long do I have to wait?", "When is my turn", "मुझे कितनी देर इंतज़ार करना होगा?", "कितना समय लगेगा", "ఇంకా ఎంత సేపు వేచి ఉండాలి?", "இன்னும் எவ்வளவு நேரம் ஆகும்?", "என் முறை எப்போது வரும்?", "ഇനി എത്ര സമയമെടുക്കും?", "എന്റെ ഊഴം എപ്പോഴാണ്?", "hello"]],
      ["later", ["I need more time, I am running late.", "मुझे थोड़ा समय चाहिए।", "मुझे थोड़ा और समय चाहिए", "నాకు మరికొంత సమయం కావాలి.", "எனக்கு இன்னும் கொஞ்சம் நேரம் வேண்டும்", "എനിക്ക് കുറച്ചുകൂടി സമയം വേണം"]],
      ["leave", ["Cancel my token", "मुझे कतार छोड़नी है", "క్యూ వదిలివేయండి", "என் டோக்கனை ரத்து செய்", "വരിയിൽ നിന്ന് പുറത്തുപോകണം"]],
      ["now", ["Who is being served now?", "अभी किसका नंबर है", "ఇప్పుడు ఎవరు ఉన్నారు", "இப்போது யார் உள்ளே இருக்கிறார்கள்?", "ഇപ്പോൾ ആരെയാണ് വിളിച്ചത്?"]],
    ];
    for (const [intent, lines] of cases) for (const line of lines) expect([line, understand(line)]).toEqual([line, intent]);
  });

  it("answers from the live queue, and never with another person's name", async () => {
    const v = await view();
    expect(answer("en", v, "status")).toBe("Your token is A 14. 6 people are ahead of you. The wait is about 18 minutes.");
    expect(answer("en", v, "now")).toBe("Token A 8 is being served now.");
    expect(answer("en", v, "later")).toBe("Nobody is behind you, so your place cannot move back.");
    for (const l of ["en", "hi", "te", "ta", "ml"] as const) for (const i of ["status", "now", "later", "leave"] as const) {
      expect(answer(l, v, i)).not.toMatch(/[{}]|Aadel|undefined/);
    }
  });

  it("stops after a fixed number of questions, and needs a real link", async () => {
    const other = (await q.join(db, counter, "Chatty", "en")).secret;
    for (let i = 0; i < q.MAX_ASKS; i++) await q.spendAsk(db, other);
    await expect(q.spendAsk(db, other)).rejects.toThrow("TOO_MANY_ASKS");
    await expect(q.spendAsk(db, "made-up")).rejects.toThrow("NOT_FOUND");
  });
});

describe("names by voice", () => {
  it("keeps only the name", () => {
    const cases = { "My name is Adel Mubarak,": "Adel Mubarak", "Deepshika,": "Deepshika", "Mera naam Ravi Kumar hai.": "Ravi Kumar", "Sunita.": "Sunita",
      "Naa peru Lakshmi.": "Lakshmi", "Venkatesh": "Venkatesh", "En peyar Priya.": "Priya", "Vanakkam, naan Karthik": "Karthik", "Ente peru Anjali aanu": "Anjali", "Njan Arjun": "Arjun", "Ennoda peru Selvi.": "Selvi", "And pair Karthik": "Karthik", "Namaskaaram, ente peru Fatima.": "Fatima", "Ente per Arjun ennaanu.": "Arjun", "Njan Lakshmiyaanu": "Lakshmi", "Andrew": "Andrew", "Enrique": "Enrique", "Naandhini": "Naandhini", "Hello, I am Naomi": "Naomi", "Ravi 98765 43210": "Ravi", "12345": "", "...": "" };
    for (const [words, name] of Object.entries(cases)) expect([words, spokenName(words)]).toEqual([words, name]);
    expect(spokenName("Venkata Subrahmanyam Narasimha Rao Garu").length).toBeLessThanOrEqual(30);
  });

  it("limits spoken names for each counter, then opens again", async () => {
    for (let i = 0; i < q.MAX_NAME_ASKS; i++) await q.spendNameAsk(db, counter.id);
    await expect(q.spendNameAsk(db, counter.id)).rejects.toThrow("TOO_MANY_NAMES");
    await db.query("update counters set name_asks_from = now() - interval '11 minutes' where id = $1", [counter.id]);
    await q.spendNameAsk(db, counter.id);
  });
});

describe("time to walk back", () => {
  it("alerts once when the wait drops to the visitor's travel time", async () => {
    await q.setTravel(db, secret, 10);
    await q.savePush(db, secret, { endpoint: "https://example.com" }, "hi");
    expect(await view()).toMatchObject({ waitMinutes: 18, travel: 10, goNow: false });
    expect(await q.duePushes(db, counter, null)).toEqual([]);
    for (let i = 0; i < 2; i++) {
      const { current } = await q.staffView(db, counter);
      await db.query("update tokens set called_at = now() - interval '3 minutes' where id = $1", [current!.id]);
      await q.act(db, counter.id, "serve", current!.id, null, "Admin");
      await q.act(db, counter.id, "call_next", null, null, "Admin");
    }
    expect(await view()).toMatchObject({ ahead: 4, waitMinutes: 12, goNow: true, near: false });
    expect(await q.duePushes(db, counter, null)).toMatchObject([{ label: "A-14", lang: "hi", kind: "go" }]);
    expect(await q.duePushes(db, counter, null)).toEqual([]);
  });
});
