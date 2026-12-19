import { counterFrom, type SlugContext } from "@/lib/guard";
import { handle } from "@/lib/http";
import { publicView } from "@/lib/queue";

export const GET = (_req: Request, ctx: SlugContext) => handle(async () => {
  const { database, counter } = await counterFrom(ctx);
  return publicView(database, counter);
});
