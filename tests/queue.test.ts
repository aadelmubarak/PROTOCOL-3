import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { answer } from "@/lib/assistant";
import { memoryDb, type Db } from "@/lib/db";
import { averageMinutes, beforeClosing, rangeScore, tokenLabel, waitMinutes, waitRange } from "@/lib/estimate";
import * as q from "@/lib/queue";
import { unchanged } from "@/lib/record";

let db: Db;
let counter: q.Counter;

beforeAll(async () => {
  db = await memoryDb();
});

beforeEach(async () => {
  await db.query("delete from counters"); // cascades to every other table
  await db.query("insert into counters (slug, name) values ('clinic', 'City Clinic')");
  counter = (await q.getCounter(db, "clinic"))!;
});

const joinMany = async (n: number) => {
  const secrets: string[] = [];
  for (let i = 1; i <= n; i++) {
    secrets.push((await q.join(db, counter, `Visitor ${i}`, "en")).secret);
    await new Promise((done) => setTimeout(done, 3)); // the embedded database only counts milliseconds
  }
  return secrets;
};
const staff = (action: q.Action, id: string | null = null, reason: string | null = null) =>
  q.act(db, counter.id, action, id, reason, "Asha");

describe("wait estimate", () => {
  it("is people ahead x average of the last 10 served", () => {
    expect(averageMinutes([180, 180], 5)).toBe(3);
    expect(averageMinutes([...Array(10).fill(60), 9999], 5)).toBe(1);
    expect(waitMinutes(6, 3)).toBe(18);
  });
  it("uses the counter default before anyone is served", () => {
    expect(averageMinutes([], 4)).toBe(4);
    expect(waitMinutes(0, 4)).toBe(0);
  });
  it("formats labels like the brief", () => {
    expect(tokenLabel("A", 9)).toBe("A-09");
    expect(tokenLabel("A", 114)).toBe("A-114");
  });
});

describe("queue", () => {
  it("gives unique numbers when many people join together", async () => {
    const all = await Promise.all(Array.from({ length: 20 }, (_, i) => q.join(db, counter, `V${i}`, "en")));
    expect(new Set(all.map((t) => t.label)).size).toBe(20);
  });

  it("runs join, wait, call and serve", async () => {
    const [a, b] = await joinMany(2);
    expect(await q.visitorView(db, b)).toMatchObject({ label: "A-02", ahead: 1, status: "waiting" });
    const id = await staff("call_next");
    expect(await q.visitorView(db, a)).toMatchObject({ status: "called", ahead: 0 });
    expect(await q.visitorView(db, b)).toMatchObject({ ahead: 1, serving: "A-01" });
    await staff("serve", id);
    expect(await q.visitorView(db, b)).toMatchObject({ ahead: 0 });
  });

  it("serves one person at a time", async () => {
    await joinMany(2);
    await staff("call_next");
    await expect(staff("call_next")).rejects.toThrow("COUNTER_BUSY");
  });

  it("moves priority ahead only with a logged reason", async () => {
    await joinMany(4);
    const third = (await q.staffView(db, counter)).waiting[2];
    await expect(staff("priority", third.id, " ")).rejects.toThrow("REASON_REQUIRED");
    await staff("priority", third.id, "Clinical priority");
    const view = await q.staffView(db, counter);
    expect(view.waiting.map((t) => t.label)).toEqual(["A-03", "A-01", "A-02", "A-04"]);
    expect(view.log[0]).toMatchObject({ action: "priority", reason: "Clinical priority", actor: "Asha" });
  });

  it("brings a skipped visitor back to the front when the counter is busy", async () => {
    await joinMany(3);
    const first = await staff("call_next");
    await staff("skip", first);
    await staff("call_next");
    await staff("recall", first);
    expect((await q.staffView(db, counter)).waiting.map((t) => t.label)).toEqual(["A-01", "A-03"]);
  });

  it("puts walk-ins in the same queue", async () => {
    await joinMany(1);
    expect((await q.addWalkIn(db, counter, "Ravi", "Asha")).label).toBe("A-02");
    expect((await q.staffView(db, counter)).waiting[1]).toMatchObject({ label: "A-02", source: "walkin" });
  });

  it("sends the near alert once, at three ahead", async () => {
    const secrets = await joinMany(5);
    await q.savePush(db, secrets[4], { endpoint: "https://push.example/5" }, "hi");
    expect(await q.duePushes(db, counter, null)).toEqual([]); // four ahead
    const id = await staff("call_next");
    await staff("serve", id);
    expect(await q.duePushes(db, counter, null)).toMatchObject([{ kind: "near", label: "A-05", lang: "hi" }]);
    expect(await q.duePushes(db, counter, null)).toEqual([]);
  });

  it("keeps names off the public screen and other tokens private", async () => {
    await joinMany(2);
    expect(JSON.stringify(await q.publicView(db, counter))).not.toContain("Visitor");
    expect(await q.visitorView(db, "guess")).toBeNull();
  });

  it("cannot act on another counter's token", async () => {
    await joinMany(1);
    await db.query("insert into counters (slug, name) values ('other', 'Other')");
    const other = (await q.getCounter(db, "other"))!;
    const id = (await q.staffView(db, counter)).waiting[0].id;
    await expect(q.act(db, other.id, "skip", id, null, "Eve")).rejects.toThrow("NOT_FOUND");
  });

  it("summarises the day", async () => {
    await joinMany(2);
    await staff("serve", await staff("call_next"));
    expect(await q.dailySummary(db, counter)).toMatchObject({ served: 1, joined: 2, averageWait: 0 });
  });
});

describe("extra features", () => {
  const order = async () => (await q.staffView(db, counter)).waiting.map((t) => t.label);
  const fresh = async () => (await q.getCounter(db, "clinic"))!;

  it("lets two people go first when a visitor needs more time", async () => {
    const s = await joinMany(5);
    await q.visitorLater(db, s[0]);
    expect(await order()).toEqual(["A-02", "A-03", "A-01", "A-04", "A-05"]);
    await q.visitorLater(db, s[1]);
    expect(await order()).toEqual(["A-03", "A-01", "A-02", "A-04", "A-05"]);
    await q.visitorLater(db, s[3]); // only one person behind
    expect(await order()).toEqual(["A-03", "A-01", "A-02", "A-05", "A-04"]);
    expect(await q.visitorView(db, s[3])).toMatchObject({ canWait: false });
    await expect(q.visitorLater(db, s[3])).rejects.toThrow("NOBODY_BEHIND");
  });

  it("cannot be used to gain a place, or after being called", async () => {
    const s = await joinMany(3);
    const view = await q.staffView(db, counter);
    await staff("priority", view.waiting[2].id, "Elderly");
    await q.visitorLater(db, s[2]);
    expect(await order()).toEqual(["A-01", "A-02", "A-03"]);
    expect((await q.staffView(db, counter)).waiting[2].priority).toBeNull();
    await staff("call_next");
    await expect(q.visitorLater(db, s[0])).rejects.toThrow("INVALID_ACTION");
  });

  it("shows a pause with its reason, adds it to the wait, and ends it on the next call", async () => {
    const [, b] = await joinMany(2);
    const before = (await q.visitorView(db, b))!.waitMinutes;
    await q.pause(db, counter.id, 10, "emergency", "Asha");
    expect(await q.visitorView(db, b)).toMatchObject({ pause: { minutes: 10, reason: "emergency" }, waitMinutes: before + 10 });
    expect((await q.publicView(db, await fresh())).pause).toMatchObject({ reason: "emergency" });
    expect((await q.staffView(db, counter)).log[0]).toMatchObject({ label: "Counter", action: "pause", reason: "emergency, 10 min" });
    await staff("call_next");
    expect((await q.publicView(db, await fresh())).pause).toBeNull();
    await q.pause(db, counter.id, 10, "break", "Asha");
    await db.query("update counters set paused_until = now() - interval '1 second'");
    expect((await q.publicView(db, await fresh())).pause).toBeNull();
  });

  it("stops QR joins when closed, but staff can still add a walk-in", async () => {
    await q.setJoining(db, counter.id, false, "Asha");
    await expect(q.join(db, counter, "Late", "en")).rejects.toThrow("JOIN_CLOSED");
    const slip = await q.addWalkIn(db, counter, "Ravi", "Asha");
    expect(slip.label).toBe("A-01"); // the refused join used no number
    expect(await q.visitorView(db, slip.secret)).toMatchObject({ label: "A-01", nickname: "Ravi" });
    await q.setJoining(db, counter.id, true, "Asha");
    expect((await q.join(db, counter, "Now", "en")).label).toBe("A-02");
  });
});

describe("honest waits", () => {
  const past = (ratio: number) => ({ quoted: 10, low: 8, high: 14, actual: 10 * ratio });
  it("gives a range that learns from past waits", () => {
    expect(waitRange(20, [])).toEqual({ low: 15, high: 28 });
    expect(waitRange(20, Array.from({ length: 10 }, () => past(1.5)))).toEqual({ low: 20, high: 30 });
    expect(waitRange(0, [])).toEqual({ low: 0, high: 0 });
  });
  it("reports how often it was right, once there is enough to say", () => {
    expect(rangeScore([past(1)])).toBeNull();
    expect(rangeScore([past(1), past(1), past(1), past(1), past(3)])).toEqual({ right: 4, of: 5 });
  });
  it("is only sure about closing time when the whole range agrees", () => {
    expect([beforeClosing(10, 20, 30), beforeClosing(10, 20, 15), beforeClosing(10, 20, 5)]).toEqual(["likely", "unsure", "unlikely"]);
  });
  it("tells a visitor and a new arrival when today looks unlikely", async () => {
    const [, , c] = await joinMany(3);
    expect((await q.visitorView(db, c))!.today).toBeNull();
    await db.query("update counters set closes_at = now() + interval '1 minute'");
    counter = (await q.getCounter(db, "clinic"))!;
    expect((await q.visitorView(db, c))!.today).toBe("unlikely");
    expect((await q.joinView(db, counter)).today).toBe("unlikely");
  });
  it("keeps places when the day ends and refuses new tokens until it opens", async () => {
    const [, b] = await joinMany(2);
    await q.setDayOver(db, counter.id, true, "Asha");
    expect(await q.visitorView(db, b)).toMatchObject({ dayOver: true, ahead: 1, status: "waiting", today: null });
    expect(answer("en", (await q.visitorView(db, b))!, "status")).toBe("Your token is A 2. Finished for today. Your place is kept for when the counter opens again.");
    await expect(q.join(db, counter, "Late", "en")).rejects.toThrow("JOIN_CLOSED");
    await q.setDayOver(db, counter.id, false, "Asha");
    expect(await q.visitorView(db, b)).toMatchObject({ dayOver: false, ahead: 1 });
    await q.join(db, counter, "Morning", "en");
  });
});

describe("call for help", () => {
  it("reaches staff, shows who answered, and never changes the order", async () => {
    const [, b] = await joinMany(2);
    await q.askHelp(db, b, true);
    let view = await q.staffView(db, counter);
    expect(view.help).toMatchObject([{ label: "A-02", seenBy: null }]);
    expect(view.waiting.map((t) => t.label)).toEqual(["A-01", "A-02"]);
    await q.answerHelp(db, counter.id, view.help[0].id, false, "Asha");
    expect((await q.visitorView(db, b))!.help).toMatchObject({ seenBy: "Asha" });
    await q.askHelp(db, b, true); // pressing again must not lose the answer
    expect((await q.visitorView(db, b))!.help).toMatchObject({ seenBy: "Asha" });
    await q.answerHelp(db, counter.id, view.help[0].id, true, "Asha");
    view = await q.staffView(db, counter);
    expect(view.help).toEqual([]);
    expect((await q.visitorView(db, b))!.help).toBeNull();
    await expect(q.askHelp(db, "wrong", true)).rejects.toThrow("INVALID_ACTION");
  });
  it("cannot be answered from another counter", async () => {
    const [a] = await joinMany(1);
    await q.askHelp(db, a, true);
    const { id } = (await q.staffView(db, counter)).help[0];
    await db.query("insert into counters (slug, name) values ('other', 'Other')");
    await expect(q.answerHelp(db, (await q.getCounter(db, "other"))!.id, id, true, "X")).rejects.toThrow("INVALID_ACTION");
  });
});

describe("queue record", () => {
  it("saves the newest entry even past the tenth", async () => {
    const [a] = await joinMany(25);
    const saved = (await q.visitorView(db, a))!.record as { id: string; hash: string };
    const { entries } = await q.publicRecord(db, counter, saved.id);
    expect(entries).toHaveLength(1);
    expect(await unchanged(entries, saved)).toBe(true);
  });
  it("passes the phone's check, hides names, reasons and calls for help, and catches changes", async () => {
    const [a, b] = await joinMany(3);
    const saved = (await q.visitorView(db, a))!.record as { id: string; hash: string };
    const { waiting } = await q.staffView(db, counter);
    await q.askHelp(db, b, true);
    await staff("priority", waiting[2].id, "Pregnant");
    await q.pause(db, counter.id, 5, "break", "Asha");
    await q.setJoining(db, counter.id, false, "Asha");
    await staff("call_next");
    const read = async () => (await q.publicRecord(db, counter, saved.id)).entries;
    const entries = await read();
    expect(entries.map((e) => e.action)).toEqual(["join:qr", "priority", "pause", "close", "call_next"]);
    expect(JSON.stringify(entries)).not.toMatch(/Pregnant|Asha|Visitor/);
    expect(await unchanged(entries, saved)).toBe(true);
    expect((await q.visitorView(db, a))!.record.priorities).toBe(1);

    expect(await unchanged(entries.filter((e) => e.action !== "priority"), saved)).toBe(false);
    await db.query("update audit_log set action = 'recall' where action = 'priority'");
    expect(await unchanged(await read(), saved)).toBe(false);
  });
});
