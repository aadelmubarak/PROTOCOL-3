import { readFileSync } from "node:fs";
import { join } from "node:path";
import { attachDatabasePool } from "@vercel/functions";
import { pgConfig } from "./pg-config.mjs";

/** The only thing the app needs from a database: run a query, get rows. */
export interface Db {
  query<T>(text: string, params?: unknown[]): Promise<T[]>;
}

const store = globalThis as unknown as { __tokentapDb?: Promise<Db> };

/** Hosted Postgres when DATABASE_URL is set; an embedded one for local development. */
export function db(): Promise<Db> {
  store.__tokentapDb ??= connect().catch((error) => {
    store.__tokentapDb = undefined; // let the next request try again
    throw error;
  });
  return store.__tokentapDb;
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    // pg sends one query at a time per connection. Drivers that bundle queries
    // stall behind Supabase's transaction pooler.
    const pool = new Pool({
      // DATABASE_PASSWORD is optional: it saves encoding symbols inside the link.
      ...pgConfig(url, process.env.DATABASE_PASSWORD),
      max: 4, idleTimeoutMillis: 5_000,
      query_timeout: 8_000, // a stuck connection becomes an error and is replaced, never a frozen page
    });
    pool.on("error", (error) => console.error("Idle database connection closed:", error.message));
    attachDatabasePool(pool); // closes idle connections before Vercel pauses the server
    return { query: async <T>(text: string, params: unknown[] = []) => (await pool.query(text, params)).rows as T[] };
  }
  if (process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is not set");
  return memoryDb();
}

export async function memoryDb(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = new PGlite();
  await pg.exec(readFileSync(join(process.cwd(), "sql", "schema.sql"), "utf8"));
  return { query: async <T>(text: string, params: unknown[] = []) => (await pg.query<T>(text, params)).rows };
}
