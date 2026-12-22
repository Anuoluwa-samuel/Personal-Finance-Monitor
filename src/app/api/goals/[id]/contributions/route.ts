import { handle, json, readJson } from "@/server/http";
import { addContribution } from "@/server/savings";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(req, async (userId) => json(await addContribution(userId, id, (await readJson(req)) as never), 201), { mutating: true });
}
