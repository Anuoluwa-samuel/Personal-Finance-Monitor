"use client";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMonth, formatShortDay } from "@/lib/format";

/**
 * Chart values are converted to JS numbers for DRAWING ONLY. Every exact figure
 * the user relies on is shown as text from the server-computed decimal strings.
 */
type Point = { bucket: string; income: number; expense: number; net: number };

const compact = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

/** Legend swatches keep the series colour; the words use the text colour so they stay readable. */
const legendText = (value: string) => <span style={{ color: "var(--foreground)" }}>{value}</span>;

const axisProps = { stroke: "var(--muted)", fontSize: 12, tickLine: false, axisLine: false } as const;

export function IncomeExpenseChart({
  points,
  granularity,
  label,
}: {
  points: Point[];
  granularity: "day" | "month";
  label: string;
}) {
  const tick = (b: string) => (granularity === "day" ? formatShortDay(b) : formatMonth(b));
  return (
    <div data-wipe role="img" aria-label={label} className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="bucket" tickFormatter={tick} interval="preserveStartEnd" minTickGap={24} {...axisProps} />
          <YAxis tickFormatter={(v: number) => compact.format(v)} width={48} {...axisProps} />
          <Tooltip
            formatter={(v) => full.format(Number(v))}
            labelFormatter={(b) => tick(String(b))}
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12 }}
          />
          <Legend formatter={legendText} />
          <Bar dataKey="income" name="Income" fill="var(--chart-1)" radius={[8, 8, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          <Bar dataKey="expense" name="Expenses" fill="var(--chart-2)" radius={[8, 8, 0, 0]} maxBarSize={22} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CashFlowChart({ points, label }: { points: Point[]; label: string }) {
  return (
    <div data-wipe role="img" aria-label={label} className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            {(["income", "expense"] as const).map((k) => (
              <linearGradient key={k} id={`flow-${k}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={k === "income" ? "var(--chart-1)" : "var(--chart-2)"} stopOpacity={0.35} />
                <stop offset="100%" stopColor={k === "income" ? "var(--chart-1)" : "var(--chart-2)"} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="bucket" tickFormatter={formatMonth} interval="preserveStartEnd" minTickGap={16} {...axisProps} />
          <YAxis tickFormatter={(v: number) => compact.format(v)} width={48} {...axisProps} />
          <Tooltip
            formatter={(v) => full.format(Number(v))}
            labelFormatter={(b) => formatMonth(String(b))}
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12 }}
          />
          <Legend formatter={legendText} />
          <Area type="monotone" dataKey="income" name="Income" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#flow-income)" isAnimationActive={false} />
          <Area type="monotone" dataKey="expense" name="Expenses" stroke="var(--chart-2)" strokeWidth={2.5} fill="url(#flow-expense)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Decorative companion to the category list beside it, which carries every name and figure as text. */
export function CategoryDonut({ slices }: { slices: { key: string; value: number; color: string }[] }) {
  return (
    <div aria-hidden="true" className="mx-auto h-48 w-48">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart accessibilityLayer={false}>
          <Pie data={slices} dataKey="value" nameKey="key" innerRadius="68%" outerRadius="100%" paddingAngle={slices.length > 1 ? 2 : 0} cornerRadius={6} stroke="none" isAnimationActive={false} rootTabIndex={-1}>
            {slices.map((s) => (
              <Cell key={s.key} fill={s.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
