import type { ReactNode } from "react";

export const cardClass = "rounded-lg border border-border bg-surface p-5";

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="max-w-prose text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </header>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="ml-2 inline-block rounded-full bg-sidebar px-2.5 py-0.5 align-middle text-xs font-medium text-foreground">{children}</span>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-surface px-6 py-10 text-center">
      <p className="text-lg font-medium">{title}</p>
      {children ? <p className="mt-1 text-muted">{children}</p> : null}
    </div>
  );
}
