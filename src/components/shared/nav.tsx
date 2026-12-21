"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/auth/require-role";

// Set ready: true as each module is built.
const items: { label: string; href: string; roles: Role[]; ready?: boolean }[] = [
  { label: "Dashboard", href: "/dashboard", roles: ["admin", "teacher", "accountant"], ready: true },
  { label: "Students", href: "/students", roles: ["admin", "accountant", "teacher"], ready: true },
  { label: "Teachers", href: "/teachers", roles: ["admin"], ready: true },
  { label: "Classes", href: "/classes", roles: ["admin"], ready: true },
  { label: "Academic years", href: "/academic-years", roles: ["admin"], ready: true },
  { label: "Subjects", href: "/subjects", roles: ["admin"], ready: true },
  { label: "Attendance", href: "/attendance", roles: ["admin", "teacher"], ready: true },
  { label: "Fees", href: "/fees", roles: ["admin", "accountant"], ready: true },
  { label: "Exams", href: "/exams", roles: ["admin", "teacher"] },
  { label: "Users", href: "/users", roles: ["admin"], ready: true},
];

export function Nav({ role }: { role: Role }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {items.filter((i) => i.roles.includes(role)).map((i) => i.ready ? (
        <Link key={i.href} href={i.href} aria-current={path.startsWith(i.href) ? "page" : undefined}
          className="rounded-md px-3 py-2 text-sm hover:bg-muted aria-[current]:bg-primary aria-[current]:text-primary-foreground">
          {i.label}
        </Link>
      ) : (
        <span key={i.href} className="whitespace-nowrap px-3 py-2 text-sm text-muted-foreground/60">{i.label} (soon)</span>
      ))}
    </nav>
  );
}
