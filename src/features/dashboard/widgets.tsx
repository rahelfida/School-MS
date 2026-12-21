import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";

export const tones = {
  pink: "bg-pink-50 text-pink-600",
  blue: "bg-blue-50 text-blue-600",
  violet: "bg-violet-50 text-violet-600",
  green: "bg-emerald-50 text-emerald-600",
};
type Tone = keyof typeof tones;

export function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-card p-5 shadow-sm">
      <h2 className="mb-4 font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function Stat({ icon: Icon, tone, label, value, hint, href }: {
  icon: LucideIcon; tone: Tone; label: string; value: string | number; hint: string; href: string;
}) {
  return (
    <Link href={href} className="rounded-2xl bg-card p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-center gap-3">
        <span className={`rounded-xl p-2.5 ${tones[tone]}`}><Icon className="size-5" /></span>
        <span className="text-sm font-semibold">{label}</span>
      </div>
      <p className="mt-3 text-3xl font-extrabold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </Link>
  );
}

export function Action({ icon: Icon, tone, label, href }: {
  icon: LucideIcon; tone: Tone; label: string; href: string;
}) {
  return (
    <Link href={href} className={`flex flex-col gap-3 rounded-xl p-4 transition hover:-translate-y-0.5 ${tones[tone]}`}>
      <Icon className="size-6" />
      <span className="flex items-center justify-between gap-2 text-sm font-bold">
        {label} <ArrowRight className="size-4" />
      </span>
    </Link>
  );
}

export function AreaChart({ data }: { data: { month: string; total: number }[] }) {
  const max = Math.max(1, ...data.map((d) => Number(d.total)));
  const points = data.map((d, i) => `${20 + i * 112},${150 - (Number(d.total) / max) * 130}`);
  return (
    <svg viewBox="0 0 600 180" className="w-full text-primary" role="img"
      aria-label={data.map((d) => `${d.month}: ${d.total}`).join(", ")}>
      <polygon points={`20,150 ${points.join(" ")} 580,150`} fill="currentColor" opacity="0.1" />
      <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth="3" />
      {data.map((d, i) => {
        const [x, y] = points[i].split(",").map(Number);
        return (
          <g key={d.month}>
            <circle cx={x} cy={y} r="4" fill="currentColor"><title>{Number(d.total).toLocaleString("en-PK")}</title></circle>
            <text x={x} y="172" textAnchor="middle" fontSize="12" fill="#5b6480">{d.month}</text>
          </g>
        );
      })}
    </svg>
  );
}