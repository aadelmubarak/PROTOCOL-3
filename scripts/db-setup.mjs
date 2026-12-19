// Creates the tables: npm run db:setup (reads DATABASE_URL from .env.local)
import { readFileSync } from "node:fs";
import pg from "pg";
import { pgConfig } from "../lib/pg-config.mjs";

if (!process.env.DATABASE_URL) throw new Error("Add DATABASE_URL to .env.local first");
const client = new pg.Client(pgConfig(process.env.DATABASE_URL, process.env.DATABASE_PASSWORD));
await client.connect();
await client.query(readFileSync("sql/schema.sql", "utf8"));
const { rows } = await client.query("select count(*)::int as count from counters");
console.log(`Database ready. Counters: ${rows[0].count}`);
await client.end();
