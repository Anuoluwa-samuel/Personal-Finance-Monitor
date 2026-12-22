import type { ReactNode } from "react";
import { ArrowDownLeft, ArrowUpRight, Scale, Wallet } from "lucide-react";

const ICONS = { balance: Wallet, income: ArrowDownLeft, expense: ArrowUpRight, net: Scale } as const;

export function StatCard({
  title,
  value,
  definition,
  icon,
  tone,
  hint,
  hero = false,
}: {
  title: string;
  value: string;
  definition: string;
  icon: keyof typeof ICONS;
  tone?: "income" | "expense";
  hint?: ReactNode;
  /** The headline card: deep green, larger figure. */
  hero?: boolean;
}) {
  const Icon = ICONS[icon];
  return (
    <div
      data-enter
      className={`relative rounded-lg p-5 ${
        hero ? "bg-gradient-to-br from-hero to-hero-2 text-white" : "border border-border bg-surface"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full ${
          hero ? "bg-white/15 text-white" : "bg-sidebar text-foreground"
        }`}
      >
        <Icon size={20} />
      </span>
      <h3 className={`pr-12 text-base font-medium ${hero ? "text-white/85" : "text-muted"}`}>{title}</h3>
      <p
        data-count
        className={`mt-3 break-words font-semibold tabular-nums tracking-tight ${hero ? "text-4xl sm:text-5xl" : "text-3xl"} ${
          tone === "income" ? "text-income" : tone === "expense" ? "text-expense" : ""
        }`}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 text-sm font-medium">{hint}</p> : null}
      <p className={`mt-2 text-sm ${hero ? "text-white/80" : "text-muted"}`}>{definition}</p>
    </div>
  );
}
