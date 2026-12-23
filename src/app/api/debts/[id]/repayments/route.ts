import { addRepayment } from "@/server/debts";
import { handle, json, readJson } from "@/server/http";

export async function POST(req: Request, ctx: RouteContext<"/api/debts/[id]/repayments">) {
  const { id } = await ctx.params;
  return handle(
    req,
    async (userId) => {
      await addRepayment(userId, id, (await readJson(req)) as never);
      return json({ ok: true }, 201);
    },
    { mutating: true },
  );
}
