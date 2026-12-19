import { getSession } from "./auth";
import { db } from "./db";
import { getCounter } from "./queue";

export type SlugContext = { params: Promise<{ slug: string }> };

export async function counterFrom(ctx: SlugContext) {
  const { slug } = await ctx.params;
  const database = await db();
  const counter = await getCounter(database, slug);
  if (!counter) throw new Error("NOT_FOUND");
  return { database, counter };
}

/** Every staff route goes through here: valid login, right counter, right role. */
export async function requireStaff(ctx: SlugContext, role: "staff" | "admin" = "staff") {
  const { slug } = await ctx.params;
  const session = await getSession(slug);
  if (!session) throw new Error("UNAUTHORIZED");
  if (role === "admin" && session.role !== "admin") throw new Error("FORBIDDEN");
  return { ...(await counterFrom(ctx)), session };
}
