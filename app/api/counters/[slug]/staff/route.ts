import { z } from "zod";
import { hashPasscode } from "@/lib/auth";
import { requireStaff, type SlugContext } from "@/lib/guard";
import { handle, nickname, passcode } from "@/lib/http";

export const POST = (req: Request, ctx: SlugContext) => handle(async () => {
  const { database, counter } = await requireStaff(ctx, "admin");
  const input = z.object({ name: nickname, passcode }).parse(await req.json());
  const added = await database.query(
    `insert into staff (counter_id, name, role, passcode_hash) values ($1, $2, 'staff', $3)
     on conflict (counter_id, lower(name)) do nothing returning id`,
    [counter.id, input.name, await hashPasscode(input.passcode)]);
  if (!added.length) throw new Error("NAME_TAKEN");
});
