import { z } from "zod";
import { createTransactionSchema } from "./transaction";

const { amount, transactionDate, idempotencyKey } = createTransactionSchema.shape;

export const createTransferSchema = z
  .object({
    fromAccountId: z.string().uuid("Choose an account"),
    toAccountId: z.string().uuid("Choose an account"),
    amount,
    transferDate: transactionDate,
    note: z.string().trim().max(200, "Keep the note under 200 characters").nullish().transform((v) => v || null),
    idempotencyKey,
  })
  .strict()
  .refine((v) => v.fromAccountId !== v.toAccountId, { message: "Choose two different accounts", path: ["toAccountId"] });

export type CreateTransferInput = z.input<typeof createTransferSchema>;
