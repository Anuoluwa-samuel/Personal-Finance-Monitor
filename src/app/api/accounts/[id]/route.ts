import { updateAccount } from "@/server/accounts";
import { handle, json, readJson } from "@/server/http";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await updateAccount(userId, id, (await readJson(req)) as never);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
