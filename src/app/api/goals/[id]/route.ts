import { handle, json, readJson } from "@/server/http";
import { deleteGoal, getGoal, updateGoal } from "@/server/savings";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async (userId) => json(await getGoal(userId, id)), { mutating: false });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await updateGoal(userId, id, (await readJson(req)) as never);
      return json({ ok: true });
    },
    { mutating: true },
  );
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await deleteGoal(userId, id);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
