"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3, BookOpen, CalendarCheck, CalendarRange, FileText, GraduationCap,
  House, PenLine, School, UserCog, Users, Wallet, CalendarClock, UserRound
} from "lucide-react";
import type { Role } from "@/lib/auth/require-role";

const all: Role[] = ["admin", "teacher", "accountant"];
const items = [
  { label: "Dashboard", href: "/dashboard", icon: House, roles: all },
  { label: "Students", href: "/students", icon: GraduationCap, roles: all },
  { label: "Teachers", href: "/teachers", icon: Users, roles: ["admin"] },
  { label: "Classes", href: "/classes", icon: School, roles: ["admin"] },
  { label: "Academic years", href: "/academic-years", icon: CalendarRange, roles: ["admin"] },
  { label: "Subjects", href: "/subjects", icon: BookOpen, roles: ["admin"] },
  { label: "Attendance", href: "/attendance", icon: CalendarCheck, roles: ["admin", "teacher"] },
  { label: "Fees", href: "/fees", icon: Wallet, roles: ["admin", "accountant"] },
  { label: "Timetable", href: "/timetable", icon: CalendarClock, roles: ["admin"] },
  { label: "My timetable", href: "/my-timetable", icon: CalendarClock, roles: ["teacher"] },
  { label: "Exams", href: "/exams", icon: FileText, roles: ["admin"] },
  { label: "Marks", href: "/exams/marks", icon: PenLine, roles: ["admin", "teacher"] },
  { label: "Results", href: "/results", icon: BarChart3, roles: ["admin", "teacher"] },
  { label: "Users", href: "/users", icon: UserCog, roles: ["admin"] },
  { label: "My profile", href: "/my-profile", icon: UserRound, roles: ["teacher"] },
  
];

export function Nav({ role }: { role: Role }) {
  const path = usePathname();
  // the longest match wins, so Marks does not also highlight Exams
  const active = items
    .filter((i) => path === i.href || path.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

 return (
  <nav className="flex gap-1 overflow-x-auto md:flex-col">
    {items.filter((i) => i.roles.includes(role)).map(({ label, href, icon: Icon }) => {
      const isActive = active === href;
      return (
        <Link key={href} href={href} aria-current={isActive ? "page" : undefined}
          className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm ${
            isActive
              ? "bg-[#e0206e] font-semibold text-white shadow-md"
              : "text-slate-300 hover:bg-white/10 hover:text-white"
          }`}>
          <Icon className="size-4" />
          {label}
        </Link>
      );
    })}
  </nav>
);
}