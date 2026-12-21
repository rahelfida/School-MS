import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { getMySections } from "@/features/attendance/queries";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Row = {
  id: string; roll_no: number;
  students: { full_name: string };
  attendance: { status: string }[];
};
const statuses = ["present", "absent", "late", "leave"];

export default async function ReportPage({ searchParams }: {
  searchParams: Promise<{ section?: string; month?: string }>;
}) {
  const me = await requireRole("admin", "teacher");
  const params = await searchParams;
  const thisMonth = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" })
    .format(new Date()).slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month ?? "") ? params.month! : thisMonth;
  const [y, m] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();

  const supabase = await createClient();
  const { data: year } = await supabase
    .from("academic_years").select("id").eq("is_current", true).maybeSingle();
  if (!year) return <p role="alert">Set a current academic year first.</p>;

  const sections = await getMySections(supabase, me.role, year.id);
  if (sections.length === 0) return <p>You are not a class teacher of any section.</p>;
  const chosen = sections.find((s) => s.id === params.section) ?? sections[0];

  const { data: rows, error } = await supabase.from("enrollments")
    .select("id, roll_no, students(full_name), attendance(status)")
    .eq("section_id", chosen.id)
    .eq("academic_year_id", year.id)
    .gte("attendance.date", `${month}-01`)
    .lte("attendance.date", `${month}-${lastDay}`)
    .order("roll_no")
    .overrideTypes<Row[], { merge: false }>();
  if (error) return <p role="alert">Could not load the report. Refresh to try again.</p>;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/attendance" className="text-sm underline">Back to marking</Link>
        <h1 className="mt-2 text-2xl font-semibold">Attendance report</h1>
      </div>

      <form className="flex flex-wrap gap-2">
        <select name="section" defaultValue={chosen.id} aria-label="Section"
          className="h-8 rounded-md border bg-card px-2 text-sm">
          {sections.map((s) => <option key={s.id} value={s.id}>{s.classes.name} {s.name}</option>)}
        </select>
        <Input name="month" type="month" defaultValue={month} aria-label="Month" className="w-44 bg-card" />
        <Button type="submit">Show</Button>
      </form>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              {statuses.map((s) => <TableHead key={s} className="capitalize">{s}</TableHead>)}
              <TableHead>Attendance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const count = (s: string) => r.attendance.filter((a) => a.status === s).length;
              const total = r.attendance.length;
              return (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.roll_no}. {r.students.full_name}</TableCell>
                  {statuses.map((s) => <TableCell key={s}>{count(s)}</TableCell>)}
                  <TableCell>
                    {total ? `${Math.round(((count("present") + count("late")) / total) * 100)}%` : "-"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}