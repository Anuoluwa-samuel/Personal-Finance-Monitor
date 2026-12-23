import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { debt, debtRepayment } from "@/db/schema";
import { AppError, notFound } from "@/lib/errors";
import { createDebtSchema, repaymentSchema, type CreateDebtInput, type RepaymentInput } from "@/validators/debt";
import { idSchema } from "@/validators/transaction";
import { decimalToMinor, minorToDecimal, parseAmount } from "./domain/money";

/** Money lent and borrowed. Every function is scoped to the `userId` from the session. */
export const MAX_DEBTS = 200;

export type DebtDTO = {
  id: string;
  direction: "owed_to_me" | "i_owe";
  person: string;
  amount: string;
  /** Still to be repaid; "0.00" when settled. */
  left: string;
  debtDate: string;
  dueDate: string | null;
  note: string | null;
  repayments: { id: string; amount: string; paidDate: string }[];
};

const decimal = (v: string) => minorToDecimal(decimalToMinor(v));

/** Unsettled first, those due soonest at the top. */
export async function listDebts(userId: string): Promise<DebtDTO[]> {
  const rows = await db.select().from(debt).where(eq(debt.userId, userId)).orderBy(desc(debt.debtDate), desc(debt.createdAt)).limit(MAX_DEBTS);
  const paid = rows.length
    ? await db.select().from(debtRepayment).where(inArray(debtRepayment.debtId, rows.map((r) => r.id))).orderBy(asc(debtRepayment.paidDate), asc(debtRepayment.createdAt))
    : [];
  const list = rows.map((d) => {
    const mine = paid.filter((p) => p.debtId === d.id);
    const left = mine.reduce((rest, p) => rest - decimalToMinor(p.amount), decimalToMinor(d.amount));
    return {
      id: d.id,
      direction: d.direction,
      person: d.person,
      amount: decimal(d.amount),
      left: minorToDecimal(left),
      debtDate: d.debtDate,
      dueDate: d.dueDate,
      note: d.note,
      repayments: mine.map((p) => ({ id: p.id, amount: decimal(p.amount), paidDate: p.paidDate })),
    };
  });
  const settled = (d: DebtDTO) => Number(d.left === "0.00");
  return list.sort((a, b) => settled(a) - settled(b) || (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
}

export async function createDebt(userId: string, raw: CreateDebtInput): Promise<void> {
  const input = createDebtSchema.parse(raw);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(debt).where(eq(debt.userId, userId));
  if (n >= MAX_DEBTS) throw new AppError("CONFLICT", `You can keep up to ${MAX_DEBTS} debts. Delete settled ones you no longer need.`);
  await db.insert(debt).values({ ...input, userId, amount: minorToDecimal(parseAmount(input.amount)) });
}

export async function addRepayment(userId: string, rawDebtId: string, raw: RepaymentInput): Promise<void> {
  const id = idSchema.parse(rawDebtId);
  const input = repaymentSchema.parse(raw);
  const amount = parseAmount(input.amount);
  await db.transaction(async (tx) => {
    // Locked so two repayments at once cannot together pay more than is owed.
    const [d] = await tx.select().from(debt).where(and(eq(debt.id, id), eq(debt.userId, userId))).for("update");
    if (!d) throw notFound("Debt");
    const [{ total }] = await tx.select({ total: sql<string>`coalesce(sum(${debtRepayment.amount}), 0)::text` }).from(debtRepayment).where(eq(debtRepayment.debtId, id));
    if (amount > decimalToMinor(d.amount) - decimalToMinor(total)) throw new AppError("VALIDATION", "That is more than is still owed", { amount: "More than is still owed" });
    await tx.insert(debtRepayment).values({ debtId: id, amount: minorToDecimal(amount), paidDate: input.paidDate });
  });
}

export async function deleteRepayment(userId: string, rawId: string): Promise<void> {
  const id = idSchema.parse(rawId);
  const mine = db.select({ id: debt.id }).from(debt).where(eq(debt.userId, userId));
  const gone = await db.delete(debtRepayment).where(and(eq(debtRepayment.id, id), inArray(debtRepayment.debtId, mine))).returning({ id: debtRepayment.id });
  if (!gone.length) throw notFound("Repayment");
}

export async function deleteDebt(userId: string, rawId: string): Promise<void> {
  const id = idSchema.parse(rawId);
  const gone = await db.delete(debt).where(and(eq(debt.id, id), eq(debt.userId, userId))).returning({ id: debt.id });
  if (!gone.length) throw notFound("Debt");
}
