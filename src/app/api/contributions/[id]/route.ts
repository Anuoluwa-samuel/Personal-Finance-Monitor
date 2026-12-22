import { handle, json } from "@/server/http";
import { deleteContribution } from "@/server/savings";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await deleteContribution(userId, id);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
