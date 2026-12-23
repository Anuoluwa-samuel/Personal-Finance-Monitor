import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { category, transactions as t } from "@/db/schema";
import { money } from "@/lib/format";
import { decimalToMinor, minorToDecimal, type CurrencyCode } from "./domain/money";
import { insights, type Expense } from "./domain/insights";
import { addDays, addMonths, lastOfMonth } from "./domain/periods";

async function expenses(userId: string, from: string, to: string): Promise<Expense[]> {
  const rows = await db
    .select({ day: t.transactionDate, category: category.name, amount: t.amount })
    .from(t)
    .innerJoin(category, eq(category.id, t.categoryId))
    .where(and(eq(t.userId, userId), eq(t.kind, "expense"), gte(t.transactionDate, from), lte(t.transactionDate, to)));
  return rows.map((r) => ({ ...r, amount: decimalToMinor(r.amount) }));
}

export async function getInsights(userId: string, today: string, currency: CurrencyCode): Promise<string[]> {
  const before = addMonths(`${today.slice(0, 7)}-01`, -1);
  const sameDay = addDays(before, Number(today.slice(8)) - 1);
  const [now, then] = await Promise.all([
    expenses(userId, `${today.slice(0, 7)}-01`, today),
    expenses(userId, before, sameDay < lastOfMonth(before) ? sameDay : lastOfMonth(before)),
  ]);
  return insights(today, now, then, (minor) => money(minorToDecimal(minor, currency), currency));
}
