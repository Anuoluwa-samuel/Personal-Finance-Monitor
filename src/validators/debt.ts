import { z } from "zod";
import { createTransactionSchema } from "./transaction";

const { amount, transactionDate: day } = createTransactionSchema.shape;

export const createDebtSchema = z
  .object({
    direction: z.enum(["owed_to_me", "i_owe"], { error: "Choose who owes whom" }),
    person: z.string().trim().min(1, "Enter a name").max(60, "Keep the name under 60 characters"),
    amount,
    debtDate: day,
    dueDate: z.union([day, z.literal("")]).nullish().transform((v) => v || null),
    note: z.string().trim().max(200, "Keep the note under 200 characters").nullish().transform((v) => v || null),
  })
  .strict()
  .refine((v) => !v.dueDate || v.dueDate >= v.debtDate, { message: "The due date is before the date of the loan", path: ["dueDate"] });

export const repaymentSchema = z.object({ amount, paidDate: day }).strict();

export type CreateDebtInput = z.input<typeof createDebtSchema>;
export type RepaymentInput = z.input<typeof repaymentSchema>;
