import { BarChart3, CalendarCheck, FileText, GraduationCap, PenLine, Users, Wallet } from "lucide-react";
import { Action, AreaChart, Panel, Stat } from "@/features/dashboard/widgets";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { TodaySchedule } from "@/features/timetable/today-schedule";

type Stats = {
  students: number; teachers: number; marked: number; attended: number;
  month: number; outstanding: number; overdue: number;
};
type Duty = { sections: { name: string; classes: { name: string } }; subjects?: { name: string } };
const money = (n: number) => Number(n).toLocaleString("en-PK", { maximumFractionDigits: 0 });

export default async function DashboardPage() {
  const me = await requireRole();
  const teacher = me.role === "teacher";
  const supabase = await createClient();

  const [stats, chart, lead, taught] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    teacher ? null : supabase.rpc("monthly_collection"),
    teacher ? supabase.from("class_teachers")
      .select("sections(name, classes(name)), academic_years!inner(is_current)")
      .eq("academic_years.is_current", true) : null,
    teacher ? supabase.from("teaching_assignments")
      .select("sections(name, classes(name)), subjects(name), academic_years!inner(is_current)")
      .eq("academic_years.is_current", true) : null,
  ]);
  if (stats.error) return <p role="alert">Could not load the dashboard. Refresh to try again.</p>;
  const s = stats.data as Stats;
  const duties = [...(lead?.data ?? []), ...(taught?.data ?? [])] as unknown as Duty[];

  const now = new Date();
  const zone = { timeZone: "Asia/Karachi" };
  const hour = Number(now.toLocaleString("en-US", { ...zone, hour: "numeric", hourCycle: "h23" }));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const attendance = s.marked ? `${Math.round((s.attended / s.marked) * 100)}%` : "-";

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-card p-6 shadow-sm">
        <div>
          <p className="text-muted-foreground">{greeting},</p>
          <h1 className="text-3xl font-extrabold">{me.full_name}</h1>
          <p className="text-sm text-muted-foreground">
            {now.toLocaleDateString("en-GB", { ...zone, weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <p className="rounded-xl bg-accent px-6 py-4 text-lg font-semibold text-accent-foreground">
          “Consistency leads to progress.”
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={GraduationCap} tone="blue" label="Students" value={s.students} hint="Active" href="/students" />
        {me.role !== "accountant" && (
          <Stat icon={CalendarCheck} tone="green" label="Attendance" value={attendance}
            hint={s.marked ? `${s.attended} of ${s.marked} today` : "Not marked today"} href="/attendance" />
        )}
        {me.role === "admin" && (
          <Stat icon={Users} tone="violet" label="Teachers" value={s.teachers} hint="Active" href="/teachers" />
        )}
        {!teacher && (
          <Stat icon={Wallet} tone="pink" label="Outstanding fees" value={money(s.outstanding)}
            hint={`${s.overdue} overdue invoices`} href="/fees/invoices" />
        )}
        {me.role === "accountant" && (
          <Stat icon={BarChart3} tone="green" label="Collected" value={money(s.month)} hint="This month" href="/fees/invoices" />
        )}
      </div>

      {me.role !== "accountant" && <TodaySchedule teacher={teacher} />}

      <div className="grid gap-4 xl:grid-cols-2">
        {teacher ? (
          <Panel title="My classes">
            {duties.length === 0 && <p className="text-sm text-muted-foreground">No classes assigned yet.</p>}
            <ul className="divide-y text-sm">
              {duties.map((d, i) => (
                <li key={i} className="flex justify-between py-3">
                  <span className="font-semibold">{d.sections.classes.name} {d.sections.name}</span>
                  <span className="text-muted-foreground">{d.subjects?.name ?? "Class teacher"}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : (
          <Panel title="Fee collection, last 6 months">
            {chart?.data ? <AreaChart data={chart.data} /> : <p role="alert">Could not load the chart.</p>}
          </Panel>
        )}

        <Panel title="Quick actions">
          <div className="grid gap-3 sm:grid-cols-3">
            {me.role !== "accountant" ? (
              <>
                <Action icon={CalendarCheck} tone="pink" label="Attendance" href="/attendance" />
                <Action icon={PenLine} tone="blue" label="Enter marks" href="/exams/marks" />
                <Action icon={BarChart3} tone="green" label="Results" href="/results" />
              </>
            ) : (
              <>
                <Action icon={FileText} tone="pink" label="Invoices" href="/fees/invoices" />
                <Action icon={Wallet} tone="blue" label="Fee setup" href="/fees/structures" />
                <Action icon={GraduationCap} tone="green" label="Students" href="/students" />
              </>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}