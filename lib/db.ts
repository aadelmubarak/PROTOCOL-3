import { readFileSync } from "node:fs";
import { join } from "node:path";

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
    const { default: postgres } = await import("postgres");
    // prepare: false is required by Supabase's transaction pooler.
    // DATABASE_PASSWORD is optional: it saves encoding symbols inside the link.
    const sql = postgres(url, { password: process.env.DATABASE_PASSWORD || undefined, prepare: false, max: 3, idle_timeout: 20, connect_timeout: 10 });
    return {
      query: async <T>(text: string, params: unknown[] = []) =>
        (await sql.unsafe(text, params as never[])) as unknown as T[],
    };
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
