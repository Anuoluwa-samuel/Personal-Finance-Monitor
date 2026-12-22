import { z } from "zod";
import { handle, json, readJson } from "@/server/http";
import { archiveGoal, completeGoal, reopenGoal, restoreGoal } from "@/server/savings";

const actions = { complete: completeGoal, reopen: reopenGoal, archive: archiveGoal, restore: restoreGoal };
const body = z.object({ action: z.enum(["complete", "reopen", "archive", "restore"]) }).strict();

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(
    req,
    async (userId) => {
      await actions[body.parse(await readJson(req)).action](userId, id);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
