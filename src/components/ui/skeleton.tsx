/** Placeholders shaped like each screen, shown while its data loads. The pulse stops under reduced motion (globals.css). */
export function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-full bg-border ${className}`} />;
}

const card = "rounded-lg border border-border bg-surface p-5";
const list = (n: number) => Array.from({ length: n }, (_, i) => i);

function Screen({ children, className = "space-y-6" }: { children: React.ReactNode; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading</span>
      {children}
    </div>
  );
}

function Heading({ action = true }: { action?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-3">
        <Bone className="h-10 w-52" />
        <Bone className="h-4 w-64 max-w-full" />
      </div>
      {action ? <Bone className="h-11 w-32" /> : null}
    </div>
  );
}

function Card({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  return (
    <div className={`${card} space-y-3 ${className}`}>
      <Bone className="h-5 w-32" />
      <Bone className="h-8 w-40" />
      {list(lines).map((i) => (
        <Bone key={i} className={`h-3 ${i % 2 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

function Rows({ count }: { count: number }) {
  return (
    <div className={`${card} divide-y divide-border !py-1`}>
      {list(count).map((i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <Bone className="h-10 w-10 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <Bone className="h-4 w-40 max-w-full" />
            <Bone className="h-3 w-24" />
          </div>
          <Bone className="h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <Screen>
      <Heading action={false} />
      <div className="flex flex-wrap gap-2">
        {list(5).map((i) => <Bone key={i} className="h-11 w-28" />)}
      </div>
      <div className={`${card} space-y-4`}>
        <Bone className="h-4 w-32" />
        <Bone className="h-12 w-64 max-w-full" />
        <Bone className="h-3 w-full max-w-lg" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {list(3).map((i) => <Card key={i} lines={1} />)}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className={`${card} h-80 space-y-4 xl:col-span-2`}>
          <Bone className="h-5 w-48" />
          <Bone className="!rounded-lg h-56 w-full" />
        </div>
        <Card lines={4} />
      </div>
    </Screen>
  );
}

export function TableSkeleton() {
  return (
    <Screen>
      <Heading />
      <div className={`${card} grid gap-3 md:grid-cols-[2fr_1fr_1fr_auto]`}>
        {list(4).map((i) => <Bone key={i} className="h-11 w-full" />)}
      </div>
      <Rows count={8} />
    </Screen>
  );
}

export function CardsSkeleton() {
  return (
    <Screen>
      <Heading />
      <div className="grid gap-4 md:grid-cols-2">
        {list(4).map((i) => <Card key={i} />)}
      </div>
    </Screen>
  );
}

export function SettingsSkeleton() {
  return (
    <Screen className="mx-auto max-w-3xl space-y-6">
      <Heading action={false} />
      {list(3).map((i) => <Card key={i} />)}
    </Screen>
  );
}

export function DetailSkeleton() {
  return (
    <Screen className="mx-auto max-w-4xl space-y-6">
      <Bone className="h-4 w-28" />
      <Card lines={2} />
      <Rows count={3} />
    </Screen>
  );
}

export function FormSkeleton() {
  return (
    <Screen className="mx-auto max-w-lg space-y-5">
      <Bone className="h-4 w-28" />
      <Bone className="h-10 w-56" />
      <div className={`${card} space-y-5`}>
        {list(4).map((i) => (
          <div key={i} className="space-y-2">
            <Bone className="h-3 w-24" />
            <Bone className="h-11 w-full" />
          </div>
        ))}
        <Bone className="h-11 w-36" />
      </div>
    </Screen>
  );
}

export function ListSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="space-y-3 rounded-lg border border-border bg-surface p-3">
      <span className="sr-only">{label}</span>
      {list(2).map((i) => (
        <div key={i} className="flex items-center justify-between gap-3">
          <div className="flex-1 space-y-2">
            <Bone className="h-4 w-32" />
            <Bone className="h-3 w-48 max-w-full" />
          </div>
          <Bone className="h-9 w-24" />
        </div>
      ))}
    </div>
  );
}
