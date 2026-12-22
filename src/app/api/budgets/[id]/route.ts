import { archiveBudget, getBudget, updateBudget } from "@/server/budgets";
import { handle, json, readJson } from "@/server/http";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async (userId) => json(await getBudget(userId, id)), { mutating: false });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await updateBudget(userId, id, (await readJson(req)) as never);
      return json({ ok: true });
    },
    { mutating: true },
  );
}

/** Budgets are archived, never erased, as on the website. */
export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await archiveBudget(userId, id);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
