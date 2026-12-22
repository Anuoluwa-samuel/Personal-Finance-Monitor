import Link from "next/link";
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
    <div className="min-h-screen pb-24 lg:pb-0 lg:pl-64">
      <a href="#main" className="skip-link">Skip to main content</a>
      {/* One header for both layouts: a top bar on phones, a sidebar from lg up. */}
      <header className="flex items-center justify-between gap-3 border-b border-border bg-sidebar px-4 py-2 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:w-64 lg:flex-col lg:items-stretch lg:justify-start lg:gap-6 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-4 lg:py-6">
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-xl font-semibold tracking-tight lg:px-3">
          <BrandMark />
          Ispentit
        </Link>
        <MainNav />
        <div className="flex items-center gap-2 lg:mt-auto lg:flex-col lg:items-stretch">
          <ThemeSelect value={theme} />
          <SignOutButton />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-6 focus:outline-none lg:px-8 lg:py-8">
        {children}
      </main>
      <LegalFooter />
    </div>
  );
}
