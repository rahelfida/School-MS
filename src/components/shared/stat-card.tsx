import Link from "next/link";

export function StatCard({ label, value, hint, href }: {
  label: string; value: string | number; hint?: string; href: string;
}) {
  return (
    <Link href={href} className="rounded-lg border bg-card p-5 transition-colors hover:border-primary">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Link>
  );
}