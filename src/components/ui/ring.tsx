/**
 * A circular percentage gauge. Decorative: wherever it appears, the same figures and status are written out in text
 * next to it. Drawn with SVG attributes only, so the content security policy needs nothing extra.
 */
export function Ring({ percent, color, size = 96 }: { percent: number; color: string; size?: number }) {
  const filled = Math.max(0, Math.min(percent, 100));
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 100 100" className="shrink-0">
      <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="11" />
      {filled > 0 ? (
        <circle cx="50" cy="50" r="42" fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" pathLength="100" strokeDasharray={`${filled} 100`} transform="rotate(-90 50 50)" />
      ) : null}
      <text x="50" y="51" textAnchor="middle" dominantBaseline="middle" fill="currentColor" fontSize="21" fontWeight="600">
        {percent.toFixed(0)}%
      </text>
    </svg>
  );
}

export const budgetColor = (status: "ok" | "approaching" | "reached" | "over") =>
  status === "over" ? "var(--expense)" : status === "ok" ? "var(--chart-2)" : "var(--warning)";
