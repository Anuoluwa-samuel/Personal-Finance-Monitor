import { handle, json, readJson } from "@/server/http";
import { getPreferences, updatePreferences } from "@/server/preferences";

export function GET(req: Request) {
  return handle(req, async (userId) => json(await getPreferences(userId)), { mutating: false });
}

export function PATCH(req: Request) {
  return handle(
    req,
    async (userId) => {
      await updatePreferences(userId, (await readJson(req)) as never);
      return json({ ok: true });
    },
    { mutating: true },
  );
}
