export type Due = { date: string; label: string; kind: "in" | "out"; amount: bigint; source: "recurring" | "debt" };
export type Running = Due & { after: bigint };

/**
 * Orders what is coming (money out first on the same day, so a shortfall is not hidden) and keeps a running balance.
 * `shortOn` is the first date the balance would go below zero.
 */
export function projectBalance(start: bigint, due: Due[]) {
  let balance = start;
  let shortOn: string | null = null;
  const items: Running[] = [...due]
    .sort((a, b) => a.date.localeCompare(b.date) || Number(a.kind === "in") - Number(b.kind === "in") || a.label.localeCompare(b.label))
    .map((d) => {
      balance += d.kind === "in" ? d.amount : -d.amount;
      if (balance < 0n && !shortOn) shortOn = d.date;
      return { ...d, after: balance };
    });
  const sum = (kind: Due["kind"]) => due.filter((d) => d.kind === kind).reduce((s, d) => s + d.amount, 0n);
  return { items, shortOn, out: sum("out"), in: sum("in") };
}
