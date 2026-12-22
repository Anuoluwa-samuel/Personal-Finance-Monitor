import { handle, json } from "@/server/http";
import { getGoal } from "@/server/savings";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async (userId) => json(await getGoal(userId, id)), { mutating: false });
}
