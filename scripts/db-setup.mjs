// Creates the tables: npm run db:setup (reads DATABASE_URL from .env.local)
import { readFileSync } from "node:fs";
import postgres from "postgres";

if (!process.env.DATABASE_URL) throw new Error("Add DATABASE_URL to .env.local first");
const sql = postgres(process.env.DATABASE_URL, { password: process.env.DATABASE_PASSWORD || undefined, prepare: false, max: 1, onnotice: () => {} });
await sql.unsafe(readFileSync("sql/schema.sql", "utf8"));
const [{ count }] = await sql`select count(*)::int as count from counters`;
console.log(`Database ready. Counters: ${count}`);
await sql.end();
