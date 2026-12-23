export function InsightsCard({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="insights" className="rounded-lg border border-border bg-surface p-5">
      <h2 id="insights" className="text-lg font-semibold">What stands out this month</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </section>
  );
}
