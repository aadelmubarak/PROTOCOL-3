import { requireStaff, type SlugContext } from "@/lib/guard";
import { handle } from "@/lib/http";
import { dailySummary } from "@/lib/queue";

export const GET = (_req: Request, ctx: SlugContext) => handle(async () => {
  const { database, counter } = await requireStaff(ctx, "admin");
  return dailySummary(database, counter);
});
