import Link from "next/link";
import { LegalFooter } from "@/components/legal/legal-footer";
import { BrandMark } from "@/components/ui/brand";
import { FormMessage } from "@/components/ui/field";

export default async function Home({ searchParams }: PageProps<"/">) {
  const deleted = (await searchParams).deleted === "1";
  return (
    <>
    <main id="main" className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-3xl flex-col justify-center gap-6 px-4 py-10">
      {deleted ? <FormMessage kind="info">Your account and all of its data were deleted.</FormMessage> : null}
      <div className="rounded-[2rem] bg-gradient-to-br from-hero to-hero-2 p-8 text-white sm:p-12">
        <BrandMark className="h-14 w-14 text-2xl" tone="bg-highlight text-highlight-foreground" />
        <h1 className="mt-6 text-5xl font-semibold tracking-tight sm:text-6xl">Ispentit</h1>
        <p className="mt-4 max-w-xl text-lg text-white/85">
          A personal finance tracker. Record what comes in and goes out, and see where your money goes.
          Ispentit organises what you enter; it is not a bank and does not verify balances.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/register" className="inline-flex min-h-11 items-center justify-center rounded-full bg-highlight px-6 py-2 font-medium text-highlight-foreground">
            Create account
          </Link>
          <Link href="/login" className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/40 px-6 py-2 font-medium text-white">
            Sign in
          </Link>
        </div>
      </div>
    </main>
    <LegalFooter />
    </>
  );
}
