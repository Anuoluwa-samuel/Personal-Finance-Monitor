import { handle, json } from "@/server/http";
import { deleteTransfer } from "@/server/transfers";

export async function DELETE(req: Request, ctx: RouteContext<"/api/transfers/[id]">) {
  const { id } = await ctx.params;
  return handle(
    req,
    async (userId) => {
      await deleteTransfer(userId, id);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
