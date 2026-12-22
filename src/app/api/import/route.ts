import { z } from "zod";
import { AppError } from "@/lib/errors";
import { handle, json, readJson } from "@/server/http";
import { IMPORT_MAX_BYTES, previewImport } from "@/server/import";
import { LIMITS, limit } from "@/server/rate-limit";

const body = z.object({ fileName: z.string().max(300), text: z.string().min(1, "Choose a CSV file") }).strict();

/** Checks a CSV and stages it. Nothing is recorded until the batch is confirmed. */
export function POST(req: Request) {
  return handle(
    req,
    async (userId) => {
      await limit(`api:${userId}:import`, LIMITS.importPreview.max, LIMITS.importPreview.windowSeconds);
      // JSON escaping can make the body longer than the file, so the file itself is measured afterwards.
      const { fileName, text } = body.parse(await readJson(req, IMPORT_MAX_BYTES * 3));
      if (Buffer.byteLength(text) > IMPORT_MAX_BYTES) {
        throw new AppError("VALIDATION", `That file is too large (limit ${IMPORT_MAX_BYTES / 1024} KB). Split it into smaller files.`);
      }
      if (text.includes("�")) throw new AppError("VALIDATION", "The file is not valid UTF-8 text. Save it as CSV (UTF-8) and try again.");
      return json(await previewImport(userId, fileName, text));
    },
    { mutating: true },
  );
}
