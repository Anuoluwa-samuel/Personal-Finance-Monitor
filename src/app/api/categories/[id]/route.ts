import { updateCategory } from "@/server/categories";
import { handle, json, readJson } from "@/server/http";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await updateCategory(userId, id, (await readJson(req)) as never);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
