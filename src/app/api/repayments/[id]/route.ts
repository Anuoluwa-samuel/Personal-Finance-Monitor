import { deleteRepayment } from "@/server/debts";
import { handle, json } from "@/server/http";

export async function DELETE(req: Request, ctx: RouteContext<"/api/repayments/[id]">) {
  const { id } = await ctx.params;
  return handle(
    req,
    async (userId) => {
      await deleteRepayment(userId, id);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
