import { and, eq, gte, lte, min, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions as t } from "@/db/schema";
import { habits, type Habits } from "./domain/habits";
import { addDays } from "./domain/periods";

/** Looks back a year, which is as long as a streak is counted. */
export async function getHabits(userId: string, today: string): Promise<Habits> {
  const [days, [{ first }]] = await Promise.all([
    db
      .select({ day: t.transactionDate, spent: sql<boolean>`bool_or(${t.kind} = 'expense')` })
      .from(t)
      .where(and(eq(t.userId, userId), gte(t.transactionDate, addDays(today, -366)), lte(t.transactionDate, today)))
      .groupBy(t.transactionDate),
    db.select({ first: min(t.transactionDate) }).from(t).where(eq(t.userId, userId)),
  ]);
  return habits(today, first, new Set(days.map((d) => d.day)), new Set(days.filter((d) => d.spent).map((d) => d.day)));
}
