import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Db } from "./db";

const scryptAsync = promisify(scrypt) as (pw: string, salt: string, len: number) => Promise<Buffer>;
const COOKIE = "tokentap_staff";
const HOURS = 12;
const MAX_FAILED = 5;

export interface Session { staffId: string; counterId: string; slug: string; name: string; role: "admin" | "staff"; }

export async function hashPasscode(passcode: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptAsync(passcode, salt, 32)).toString("hex")}`;
}

export async function checkPasscode(passcode: string, stored: string) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(await scryptAsync(passcode, salt, 32), Buffer.from(hash, "hex"));
}

const store = globalThis as unknown as { __tokentapKey?: Uint8Array };
function key() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return new TextEncoder().encode(secret);
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be at least 32 characters");
  return (store.__tokentapKey ??= randomBytes(32)); // development only
}

export async function startSession(session: Session) {
  const jwt = await new SignJWT({ ...session }).setProtectedHeader({ alg: "HS256" })
    .setIssuedAt().setExpirationTime(`${HOURS}h`).sign(key());
  (await cookies()).set(COOKIE, jwt, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Returns the session only if it belongs to this counter. */
export async function getSession(slug: string): Promise<Session | null> {
  const jwt = (await cookies()).get(COOKIE)?.value;
  if (!jwt) return null;
  try {
    const { payload } = await jwtVerify<Session>(jwt, key(), { algorithms: ["HS256"] });
    return payload.slug === slug ? payload : null;
  } catch {
    return null;
  }
}

/** Checks a login and locks the account for 5 minutes after 5 wrong passcodes. */
export async function login(db: Db, slug: string, name: string, passcode: string): Promise<Session> {
  const [row] = await db.query<{ id: string; counter_id: string; name: string; role: "admin" | "staff"; passcode_hash: string; locked: boolean }>(
    `select s.id, s.counter_id, s.name, s.role, s.passcode_hash, coalesce(s.locked_until > now(), false) as locked
     from staff s join counters c on c.id = s.counter_id where c.slug = $1 and lower(s.name) = lower($2)`, [slug, name]);
  if (row?.locked) throw new Error("LOCKED");
  if (!row || !(await checkPasscode(passcode, row.passcode_hash))) {
    if (row) {
      await db.query(
        `update staff set failed_logins = case when failed_logins + 1 >= ${MAX_FAILED} then 0 else failed_logins + 1 end,
         locked_until = case when failed_logins + 1 >= ${MAX_FAILED} then now() + interval '5 minutes' else locked_until end
         where id = $1`, [row.id]);
    }
    throw new Error("BAD_LOGIN");
  }
  await db.query("update staff set failed_logins = 0, locked_until = null where id = $1", [row.id]);
  return { staffId: row.id, counterId: row.counter_id, slug, name: row.name, role: row.role };
}
