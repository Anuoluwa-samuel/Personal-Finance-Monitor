import { deleteDebt } from "@/server/debts";
import { handle, json } from "@/server/http";

export async function DELETE(req: Request, ctx: RouteContext<"/api/debts/[id]">) {
  const { id } = await ctx.params;
  return handle(
    req,
    async (userId) => {
      await deleteDebt(userId, id);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
