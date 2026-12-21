import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveAttendance } from "@/features/attendance/actions";
import { SaveForm } from "@/features/students/save-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

type Section = { id: string; name: string; classes: { name: string } };
type Row = {
  id: string; roll_no: number;
  students: { full_name: string };
  attendance: { status: string }[];
};

export default async function AttendancePage({ searchParams }: {
  searchParams: Promise<{ section?: string; date?: string }>;
}) {
  const me = await requireRole("admin", "teacher");
  const params = await searchParams;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
  const date = params.date || today;

  const supabase = await createClient();
  const { data: year } = await supabase
    .from("academic_years").select("id").eq("is_current", true).maybeSingle();
  if (!year) return <p role="alert">Set a current academic year first.</p>;

  let sections: Section[] = [];
  if (me.role === "admin") {
    const { data } = await supabase.from("sections")
      .select("id, name, classes(name)")
      .overrideTypes<Section[], { merge: false }>();
    sections = data ?? [];
  } else {
    const { data } = await supabase.from("class_teachers")
      .select("sections(id, name, classes(name))").eq("academic_year_id", year.id)
      .overrideTypes<{ sections: Section }[], { merge: false }>();
    sections = (data ?? []).map((r) => r.sections);
  }

  if (sections.length === 0) {
    return <p className="text-muted-foreground">You are not a class teacher of any section.</p>;
  }
  const chosen = sections.find((s) => s.id === params.section) ?? sections[0];

  const { data: rows, error } = await supabase.from("enrollments")
    .select("id, roll_no, students!inner(full_name), attendance(status)")
    .eq("section_id", chosen.id)
    .eq("academic_year_id", year.id)
    .eq("students.status", "active")
    .eq("attendance.date", date)
    .order("roll_no")
    .overrideTypes<Row[], { merge: false }>();

  if (error) return <p role="alert">Could not load students. Check the date and try again.</p>;
  const marked = rows.some((r) => r.attendance.length > 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Attendance</h1>
      <Link href="/attendance/report" className="text-sm underline">Monthly report</Link>

      <form className="flex flex-wrap gap-2">
        <select name="section" defaultValue={chosen.id} aria-label="Section"
          className="h-8 rounded-md border bg-card px-2 text-sm">
          {sections.map((s) => <option key={s.id} value={s.id}>{s.classes.name} {s.name}</option>)}
        </select>
        <Input name="date" type="date" defaultValue={date} max={today} aria-label="Date" className="w-44 bg-card" />
        <Button type="submit">Show</Button>
      </form>

      <p className="text-sm text-muted-foreground">
        {marked ? "Already marked. Saving will update it." : "Not marked yet."}
      </p>

      {rows.length === 0 ? (
        <p>No active students in this section.</p>
      ) : (
        <SaveForm key={`${chosen.id}-${date}`} action={saveAttendance} canEdit>
          <input type="hidden" name="date" value={date} />
          <ul className="divide-y md:col-span-2">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="text-sm font-medium">{r.roll_no}. {r.students.full_name}</span>
                <div role="radiogroup" aria-label={r.students.full_name} className="flex flex-wrap gap-3">
                  {["present", "absent", "late", "leave"].map((s) => (
                    <label key={s} className="flex items-center gap-1 text-sm capitalize">
                      <input type="radio" name={`status_${r.id}`} value={s} className="accent-primary"
                        defaultChecked={(r.attendance[0]?.status ?? "present") === s} />
                      {s}
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </SaveForm>
      )}
    </div>
  );
}