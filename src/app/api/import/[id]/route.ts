import { handle, json } from "@/server/http";
import { confirmImport, discardImport } from "@/server/import";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(req, async (userId) => json(await confirmImport(userId, id)), { mutating: true });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await discardImport(userId, id);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
