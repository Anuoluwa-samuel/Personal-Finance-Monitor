import type { Habits } from "@/server/domain/habits";

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function HabitsCard({ habits }: { habits: Habits }) {
  return (
    <section aria-labelledby="habits" className="rounded-lg border border-border bg-surface p-5">
      <h2 id="habits" className="text-sm font-medium">Your habits</h2>
      <p className="mt-1">
        <span aria-hidden="true">🔥 </span>
        <strong>{days(habits.streak)}</strong> {habits.streak ? "recording streak" : "streak. Record something today to start one."}
      </p>
      <p>
        <span aria-hidden="true">🌱 </span>
        <strong>{days(habits.noSpendDays)}</strong> with no spending this month
      </p>
    </section>
  );
}
