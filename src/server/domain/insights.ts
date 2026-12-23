import { addDays } from "./periods";

export type Expense = { day: string; category: string; amount: bigint };

const percent = (part: bigint, whole: bigint) => Number((part * 100n + whole / 2n) / whole);
const isWeekend = (day: string) => [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay());

function byCategory(rows: Expense[]) {
  const totals = new Map<string, bigint>();
  for (const r of rows) totals.set(r.category, (totals.get(r.category) ?? 0n) + r.amount);
  return totals;
}

/**
 * Short sentences about this month's spending. `now` is this month up to today; `before` is the same days of last
 * month. `money` formats an amount in minor units. Says nothing rather than guess from very little.
 */
export function insights(today: string, now: Expense[], before: Expense[], money: (minor: bigint) => string): string[] {
  const total = now.reduce((s, r) => s + r.amount, 0n);
  if (total === 0n) return [];
  const out: string[] = [];
  const current = byCategory(now);
  const previous = byCategory(before);
  const [top, topAmount] = [...current].sort((a, b) => (b[1] > a[1] ? 1 : -1))[0];
  out.push(`${top} takes the most: ${money(topAmount)}, ${percent(topAmount, total)}% of your spending this month.`);

  // The category that moved most, in money, among those big enough before to compare with.
  const change = (name: string) => current.get(name)! - previous.get(name)!;
  const size = (n: bigint) => (n < 0n ? -n : n);
  const moved = [...current.keys()].filter((c) => (previous.get(c) ?? 0n) > 0n).sort((a, b) => (size(change(b)) > size(change(a)) ? 1 : -1))[0];
  if (moved) {
    const by = percent(size(change(moved)), previous.get(moved)!);
    if (by >= 10) out.push(`${moved} is ${change(moved) > 0n ? "up" : "down"} ${by}% compared with the same days last month.`);
  }

  if (now.length >= 5) {
    let weekendDays = 0;
    let days = 0;
    for (let day = `${today.slice(0, 7)}-01`; day <= today; day = addDays(day, 1), days++) if (isWeekend(day)) weekendDays++;
    const weekend = now.filter((r) => isWeekend(r.day)).reduce((s, r) => s + r.amount, 0n);
    if (weekendDays && days > weekendDays) {
      const perWeekendDay = weekend / BigInt(weekendDays);
      const perWeekday = (total - weekend) / BigInt(days - weekendDays);
      if (perWeekendDay > (perWeekday * 3n) / 2n) out.push(`You spend more at weekends: ${money(perWeekendDay)} a day, against ${money(perWeekday)} on weekdays.`);
    }
    const biggest = now.reduce((a, b) => (b.amount > a.amount ? b : a));
    out.push(`Your biggest single expense was ${money(biggest.amount)} on ${biggest.category}.`);
  }
  return out;
}
