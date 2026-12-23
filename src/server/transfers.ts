import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { moneyAccount, moneyTransfer } from "@/db/schema";
import { AppError, notFound } from "@/lib/errors";
import { idSchema } from "@/validators/transaction";
import { createTransferSchema, type CreateTransferInput } from "@/validators/transfer";
import { decimalToMinor, minorToDecimal, parseAmount } from "./domain/money";

/** Moving money between a person's own accounts. Every function is scoped to the `userId` from the session. */
export type TransferDTO = { id: string; fromName: string; toName: string; amount: string; transferDate: string; note: string | null };

/** Newest first. */
export async function listTransfers(userId: string): Promise<TransferDTO[]> {
  const source = alias(moneyAccount, "source");
  const target = alias(moneyAccount, "target");
  const rows = await db
    .select({ m: moneyTransfer, fromName: source.name, toName: target.name })
    .from(moneyTransfer)
    .innerJoin(source, eq(source.id, moneyTransfer.fromAccountId))
    .innerJoin(target, eq(target.id, moneyTransfer.toAccountId))
    .where(eq(moneyTransfer.userId, userId))
    .orderBy(desc(moneyTransfer.transferDate), desc(moneyTransfer.createdAt))
    .limit(30);
  return rows.map(({ m, fromName, toName }) => ({
    id: m.id,
    fromName,
    toName,
    amount: minorToDecimal(decimalToMinor(m.amount)),
    transferDate: m.transferDate,
    note: m.note,
  }));
}

/** A repeated idempotency key records nothing more. */
export async function createTransfer(userId: string, raw: CreateTransferInput): Promise<void> {
  const input = createTransferSchema.parse(raw);
  const usable = await db
    .select({ id: moneyAccount.id })
    .from(moneyAccount)
    .where(and(eq(moneyAccount.userId, userId), inArray(moneyAccount.id, [input.fromAccountId, input.toAccountId]), isNull(moneyAccount.archivedAt)));
  if (usable.length !== 2) throw new AppError("VALIDATION", "Choose two of your accounts", { toAccountId: "That account is not available" });
  await db
    .insert(moneyTransfer)
    .values({ ...input, userId, amount: minorToDecimal(parseAmount(input.amount)) })
    .onConflictDoNothing({ target: [moneyTransfer.userId, moneyTransfer.idempotencyKey] });
}

export async function deleteTransfer(userId: string, rawId: string): Promise<void> {
  const id = idSchema.parse(rawId);
  const gone = await db.delete(moneyTransfer).where(and(eq(moneyTransfer.id, id), eq(moneyTransfer.userId, userId))).returning({ id: moneyTransfer.id });
  if (!gone.length) throw notFound("Transfer");
}
