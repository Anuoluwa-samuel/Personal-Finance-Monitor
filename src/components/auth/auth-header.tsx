import type { LucideIcon } from "lucide-react";

/** Icon tile, heading and one line of explanation at the top of a sign-in card. */
export function AuthHeader({ Icon, title, children }: { Icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span aria-hidden="true" className="grid h-20 w-20 place-items-center rounded-3xl border border-border bg-sidebar">
        <Icon size={38} strokeWidth={1.75} />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-xs text-muted">{children}</p>
    </div>
  );
}
