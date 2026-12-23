import Link from "next/link";
import { Search } from "lucide-react";
import { redirect } from "next/navigation";
import { LegalFooter } from "@/components/legal/legal-footer";
import { BrandMark } from "@/components/ui/brand";
import { MainNav } from "@/components/app-shell/main-nav";
import { ThemeSelect } from "@/components/app-shell/theme-select";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { getTheme } from "@/server/preferences";
import { getSessionUser } from "@/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const theme = await getTheme(user.id);
  return (
    <div className="min-h-screen pb-28 lg:pb-4 lg:pl-20">
      <a href="#main" className="skip-link">Skip to main content</a>
      <header className="glass print:hidden mx-3 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[1.5rem] py-2 pl-4 pr-2 lg:mx-auto lg:w-[calc(100%-2rem)] lg:max-w-[76rem] lg:rounded-full">
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-xl font-semibold tracking-tight">
          <BrandMark />
          Ispentit
        </Link>
        <form action="/transactions" method="get" role="search" className="order-last flex w-full items-center gap-2 rounded-full border border-border bg-surface pl-4 pr-1 md:order-none md:w-auto md:max-w-sm md:flex-1">
          <Search size={16} aria-hidden="true" className="text-muted" />
          <label htmlFor="find" className="sr-only">Find a transaction</label>
          <input id="find" name="q" type="search" placeholder="Find a transaction" className="min-h-11 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted" />
        </form>
        <div className="flex items-center gap-2">
          <ThemeSelect value={theme} />
          <SignOutButton />
        </div>
      </header>
      {/* Outside the header: a blurred parent would trap the fixed dock inside it. */}
      <div className="print:hidden">
        <MainNav />
      </div>
      <main id="main" tabIndex={-1} className="mx-auto max-w-[78rem] px-3 py-4 focus:outline-none lg:px-4 lg:py-5">
        <div data-glass>{children}</div>
      </main>
      <div className="print:hidden">
        <LegalFooter />
      </div>
    </div>
  );
}
