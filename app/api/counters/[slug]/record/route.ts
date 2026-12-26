import { z } from "zod";
import { counterFrom, type SlugContext } from "@/lib/guard";
import { handle } from "@/lib/http";
import { publicRecord } from "@/lib/queue";

/** The public queue record. `from` is the entry a phone saved when its visitor joined. */
export const GET = (req: Request, ctx: SlugContext) => handle(async () => {
  const from = z.string().regex(/^\d{1,18}$/).nullable().parse(new URL(req.url).searchParams.get("from"));
  const { database, counter } = await counterFrom(ctx);
  return publicRecord(database, counter, from);
});
