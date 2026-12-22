"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, LayoutDashboard, Menu, PieChart, Repeat, Settings, Tags, Target, Wallet, X, type LucideIcon } from "lucide-react";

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
  { href: "/recurring", label: "Recurring", Icon: Repeat },
  { href: "/accounts", label: "Accounts", Icon: Wallet },
  { href: "/categories", label: "Categories", Icon: Tags },
  { href: "/settings", label: "Settings", Icon: Settings },
];

/** Desktop: a sidebar list. Phone: a bottom tab bar whose "Menu" button opens the rest; closes on navigation or Escape. */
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
          className={`flex min-h-11 items-center rounded-2xl lg:flex-row lg:justify-start lg:gap-3 lg:rounded-full lg:px-4 lg:text-base ${
            compact ? "flex-col justify-center gap-0.5 px-1 py-1.5 text-[0.6875rem]" : "gap-3 px-4 text-base"
          } ${current ? "bg-highlight font-semibold text-highlight-foreground" : "text-muted hover:text-foreground"}`}
        >
          <Icon size={20} aria-hidden="true" />
          {label}
        </Link>
      </li>
    );
  };

  const moreActive = SECONDARY.some((i) => isCurrent(i.href));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:static lg:border-0 lg:bg-transparent lg:p-0"
    >
      <ul className="flex items-stretch gap-1 lg:flex-col">
        {PRIMARY.map((i) => link(i, true))}
        <li className="min-w-0 flex-1 lg:hidden">
          <button
            ref={button}
            type="button"
            className={`flex min-h-11 w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[0.6875rem] ${
              moreActive || open ? "bg-highlight font-semibold text-highlight-foreground" : "text-muted"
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
        className={`${open ? "flex" : "hidden"} absolute inset-x-2 bottom-full mb-2 flex-col gap-1 rounded-lg border border-border bg-surface p-2 shadow-xl lg:static lg:mb-0 lg:mt-1 lg:flex lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
      >
        {SECONDARY.map((i) => link(i, false))}
      </ul>
    </nav>
  );
}
