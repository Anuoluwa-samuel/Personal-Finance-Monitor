import { addDays } from "./periods";

export type Habits = {
  /** Days in a row, up to today, with something recorded. Today not being recorded yet does not break it. */
  streak: number;
  /** Finished days this month with no expense, counted from the first thing ever recorded. */
  noSpendDays: number;
};

/** `recorded` and `spent` are YYYY-MM-DD days; `first` is the day of the earliest entry. */
export function habits(today: string, first: string | null, recorded: Set<string>, spent: Set<string>): Habits {
  let streak = 0;
  for (let day = recorded.has(today) ? today : addDays(today, -1); recorded.has(day); day = addDays(day, -1)) streak++;
  let noSpendDays = 0;
  if (first) {
    const monthStart = `${today.slice(0, 7)}-01`;
    for (let day = first > monthStart ? first : monthStart; day < today; day = addDays(day, 1)) if (!spent.has(day)) noSpendDays++;
  }
  return { streak, noSpendDays };
}
