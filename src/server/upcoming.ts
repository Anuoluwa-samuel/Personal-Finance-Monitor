import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { recurringOccurrence as occ, recurringRule as rr } from "@/db/schema";
import { getDashboard } from "./analytics";
import { listDebts } from "./debts";
import { decimalToMinor, minorToDecimal, type CurrencyCode } from "./domain/money";
import { addDays, todayIn } from "./domain/periods";
import { nthOccurrence } from "./domain/recurrence";
import { projectBalance, type Due } from "./domain/upcoming";
import { generateOccurrences } from "./recurring";

export const DAYS_AHEAD = 30;

export type UpcomingDTO = {
  today: string;
  currency: CurrencyCode;
  balance: string;
  out: string;
  in: string;
  shortOn: string | null;
  items: { date: string; label: string; kind: "in" | "out"; source: "recurring" | "debt"; amount: string; after: string }[];
};

/** Unconfirmed and coming recurring items, and debts with a due date, up to 30 days ahead. Overdue ones included. */
export async function getUpcoming(userId: string, now = new Date()): Promise<UpcomingDTO> {
  await generateOccurrences({ userId, now });
  const { currency, timezone, recordedBalance } = await getDashboard(userId, {});
  const today = todayIn(timezone, now);
  const until = addDays(today, DAYS_AHEAD);
  const [pending, rules, debts] = await Promise.all([
    db
      .select({ date: occ.scheduledFor, label: rr.description, kind: rr.kind, amount: rr.amount })
      .from(occ)
      .innerJoin(rr, eq(rr.id, occ.ruleId))
      .where(and(eq(occ.userId, userId), eq(occ.status, "pending"))),
    db.select().from(rr).where(and(eq(rr.userId, userId), eq(rr.status, "active"))),
    listDebts(userId),
  ]);

  const way = (kind: "income" | "expense") => (kind === "income" ? ("in" as const) : ("out" as const));
  const due: Due[] = pending.map((p) => ({ date: p.date, label: p.label, kind: way(p.kind), amount: decimalToMinor(p.amount), source: "recurring" }));
  for (const r of rules) {
    for (let k = r.nextIndex; ; k++) {
      const date = nthOccurrence(r.startDate, r.frequency, r.intervalCount, k);
      if (date > until || (r.endDate && date > r.endDate)) break;
      due.push({ date, label: r.description, kind: way(r.kind), amount: decimalToMinor(r.amount), source: "recurring" });
    }
  }
  for (const d of debts) {
    if (d.left === "0.00" || !d.dueDate || d.dueDate > until) continue;
    const mine = d.direction === "i_owe";
    due.push({ date: d.dueDate, label: mine ? `Repay ${d.person}` : `${d.person} repays you`, kind: mine ? "out" : "in", amount: decimalToMinor(d.left), source: "debt" });
  }

  const p = projectBalance(decimalToMinor(recordedBalance), due);
  return {
    today,
    currency,
    balance: recordedBalance,
    out: minorToDecimal(p.out),
    in: minorToDecimal(p.in),
    shortOn: p.shortOn,
    items: p.items.map((i) => ({ date: i.date, label: i.label, kind: i.kind, source: i.source, amount: minorToDecimal(i.amount), after: minorToDecimal(i.after) })),
  };
}
