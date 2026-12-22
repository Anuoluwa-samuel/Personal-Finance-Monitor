import { handle, json } from "@/server/http";
import { listCategoryHistory } from "@/server/transactions";

/** The phone app matches against this on the device, so what is typed is never sent. */
export function GET(req: Request) {
  return handle(req, async (userId) => json(await listCategoryHistory(userId)), { mutating: false });
}
