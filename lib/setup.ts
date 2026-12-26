import { randomBytes } from "node:crypto";
import { hashPasscode } from "./auth";
import type { Db } from "./db";
import { getCounter, join, addWalkIn } from "./queue";

const slugify = (name: string) =>
  (name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "counter") +
  "-" + randomBytes(3).toString("hex");

export interface NewCounter { name: string; service: string; minutes: number; adminName: string; passcode: string; }

export async function createCounter(db: Db, input: NewCounter) {
  const slug = slugify(input.name);
  const passcodeHash = await hashPasscode(input.passcode);
  // One statement, so a counter can never exist without its admin.
  await db.query(
    `with c as (insert into counters (slug, name, service, default_minutes) values ($1, $2, $3, $4) returning id)
     insert into staff (counter_id, name, role, passcode_hash) select id, $5, 'admin', $6 from c`,
    [slug, input.name, input.service, input.minutes, input.adminName, passcodeHash]);
  return slug;
}

/**
 * Sample data matching the brief: 7 people served at 3 minutes each, A-08 at the counter
 * and A-09 to A-13 waiting. The next person to scan gets A-14: 6 ahead, about 18 minutes.
 */
export async function createDemo(db: Db) {
  const passcode = String(100000 + (randomBytes(4).readUInt32BE() % 900000));
  const slug = await createCounter(db, { name: "Demo Clinic", service: "General OPD", minutes: 3, adminName: "Admin", passcode });
  const counter = (await getCounter(db, slug))!;
  const names = [
    "Meena", "Harishwaran", "Jaayish", "Jai Aakash", "Ibrahim", "Yash Gawde", "Saurav Gowda", // served
    "Aadel Mubarak", // at the counter
    "Deepshika Kamal", "Ravikiran", "Vishnu Priyan", "Alshifa", "Thiyagavarshini", // waiting
  ];
  for (const [i, name] of names.entries()) {
    if (i === 10) await addWalkIn(db, counter, name, "Admin");
    else await join(db, counter, name, "en");
  }
  await db.query(
    `update tokens set status = 'served', call_count = 1, created_at = now() - make_interval(mins => 40 - number * 2),
       called_at = now() - make_interval(mins => (8 - number) * 3),
       quoted_minutes = 13 + number, quoted_low = 10 + number, quoted_high = 17 + number, served_at = now() - make_interval(mins => (7 - number) * 3)
     where counter_id = $1 and number <= 7`, [counter.id]);
  await db.query("update tokens set status = 'called', call_count = 1, called_at = now() where counter_id = $1 and number = 8", [counter.id]);
  return { slug, name: "Admin", passcode };
}
