import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/ui/brand";
import { LegalFooter } from "@/components/legal/legal-footer";
import { getSessionUser } from "@/server/session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getSessionUser()) redirect("/dashboard");
  return (
    <>
      <main id="main" className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 self-center text-xl font-semibold tracking-tight">
          <BrandMark />
          Ispentit
        </Link>
        <div className="flex flex-col gap-5 rounded-lg border border-border bg-surface p-6 shadow-sm">{children}</div>
      </main>
      <LegalFooter />
    </>
  );
}
