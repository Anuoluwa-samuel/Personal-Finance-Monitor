export function BrandMark({ className = "h-8 w-8 text-base", tone = "bg-accent text-accent-foreground" }: { className?: string; tone?: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-semibold ${tone} ${className}`}>
      ₦
    </span>
  );
}
