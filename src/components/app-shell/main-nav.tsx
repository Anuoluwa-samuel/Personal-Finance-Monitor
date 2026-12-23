"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, CalendarClock, HandCoins, LayoutDashboard, Menu, PieChart, Repeat, Settings, Tags, Target, Wallet, X, type LucideIcon } from "lucide-react";

type Item = { href: string; label: string; Icon: LucideIcon };

/** Shown in the phone tab bar. */
const PRIMARY: Item[] = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", Icon: ArrowLeftRight },
  { href: "/budgets", label: "Budgets", Icon: PieChart },
  { href: "/goals", label: "Goals", Icon: Target },
];
/** Behind the phone "Menu" button. */
const SECONDARY: Item[] = [
  { href: "/bills", label: "Upcoming", Icon: CalendarClock },
  { href: "/recurring", label: "Recurring", Icon: Repeat },
  { href: "/accounts", label: "Accounts", Icon: Wallet },
  { href: "/debts", label: "Debts", Icon: HandCoins },
  { href: "/categories", label: "Categories", Icon: Tags },
  { href: "/settings", label: "Settings", Icon: Settings },
];

/** Desktop: a floating icon dock on the left. Phone: a bottom tab bar whose "Menu" button opens the rest; closes on navigation or Escape. */
export function MainNav() {
  const pathname = usePathname();
  // The menu counts as open only on the page where it was opened, so navigating closes it without an effect.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn === pathname;
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenedOn(null);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isCurrent = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const link = ({ href, label, Icon }: Item, compact: boolean) => {
    const current = isCurrent(href);
    return (
      <li key={href} className={compact ? "min-w-0 flex-1 lg:flex-none" : undefined}>
        <Link
          href={href}
          aria-current={current ? "page" : undefined}
          className={`group relative flex min-h-11 items-center rounded-2xl lg:size-11 lg:flex-row lg:justify-center lg:gap-0 lg:rounded-full lg:p-0 ${
            compact ? "flex-col justify-center gap-0.5 px-1 py-1.5 text-[0.6875rem]" : "gap-3 px-4 text-base"
          } ${current ? "bg-accent font-semibold text-accent-foreground" : "text-muted hover:bg-sidebar hover:text-foreground"}`}
        >
          <Icon size={20} aria-hidden="true" />
          {/* On the desktop dock the name is a tooltip; it stays readable to screen readers. */}
          <span className="lg:pointer-events-none lg:absolute lg:left-full lg:ml-3 lg:whitespace-nowrap lg:rounded-md lg:border lg:border-border lg:bg-background lg:px-2.5 lg:py-1.5 lg:text-xs lg:font-medium lg:text-foreground lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100">
            {label}
          </span>
        </Link>
      </li>
    );
  };

  const moreActive = SECONDARY.some((i) => isCurrent(i.href));

  return (
    <nav
      aria-label="Main"
      className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[1.75rem] p-1.5 lg:inset-x-auto lg:bottom-auto lg:left-4 lg:top-1/2 lg:-translate-y-1/2 lg:rounded-full"
    >
      <ul className="flex items-stretch gap-1 lg:flex-col lg:items-center">
        {PRIMARY.map((i) => link(i, true))}
        <li className="min-w-0 flex-1 lg:hidden">
          <button
            ref={button}
            type="button"
            className={`flex min-h-11 w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[0.6875rem] ${
              moreActive || open ? "bg-accent font-semibold text-accent-foreground" : "text-muted"
            }`}
            aria-expanded={open}
            aria-controls="main-menu"
            onClick={() => setOpenedOn(open ? null : pathname)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            Menu
          </button>
        </li>
      </ul>
      <ul
        id="main-menu"
        className={`${open ? "flex" : "hidden"} absolute inset-x-2 bottom-full mb-2 flex-col gap-1 rounded-lg border border-border bg-background p-2 shadow-xl lg:static lg:mb-0 lg:mt-1 lg:flex lg:items-center lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
      >
        {SECONDARY.map((i) => link(i, false))}
      </ul>
    </nav>
  );
}
