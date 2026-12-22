import { handle, json, readJson } from "@/server/http";
import { deleteRule, updateRule } from "@/server/recurring";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await updateRule(userId, id, (await readJson(req)) as never);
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
      await deleteRule(userId, id);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
