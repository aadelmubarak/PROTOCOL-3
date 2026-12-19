// Adds random session and push keys to .env.local without printing them: npm run keys
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import * as webpush from "web-push";

const file = ".env.local";
const current = existsSync(file) ? readFileSync(file, "utf8") : "";
const keys = webpush.generateVAPIDKeys();
const values = { SESSION_SECRET: randomBytes(32).toString("hex"), VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey };
if (/^VAPID_/m.test(current)) { delete values.VAPID_PUBLIC_KEY; delete values.VAPID_PRIVATE_KEY; }
if (/^SESSION_SECRET=/m.test(current)) delete values.SESSION_SECRET;
const lines = Object.entries(values).map(([k, v]) => `${k}=${v}`);
if (lines.length) appendFileSync(file, `${current && !current.endsWith("\n") ? "\n" : ""}${lines.join("\n")}\n`);
console.log(lines.length ? `Added ${Object.keys(values).join(", ")} to ${file}` : "Keys already exist");
