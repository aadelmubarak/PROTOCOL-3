import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { memoryDb, type Db } from "@/lib/db";
import { averageMinutes, tokenLabel, waitMinutes } from "@/lib/estimate";
import * as q from "@/lib/queue";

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
