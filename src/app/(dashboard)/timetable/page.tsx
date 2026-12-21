import Link from "next/link";
import { ActionForm } from "@/components/shared/action-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { moveLesson } from "@/features/timetable/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Lesson = {
  id: string; day: number; period_id: string;
  teaching_assignments: { subjects: { name: string }; teachers: { profiles: { full_name: string } } };
};
type Section = { id: string; name: string; classes: { name: string } };
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const colors = ["bg-pink-50 text-pink-700", "bg-blue-50 text-blue-700", "bg-violet-50 text-violet-700",
  "bg-emerald-50 text-emerald-700", "bg-amber-50 text-amber-700"];

export default async function TimetablePage({ searchParams }: {
  searchParams: Promise<{ section?: string }>;
}) {
  await requireRole("admin");
  const params = await searchParams;
  const supabase = await createClient();

  const [sections, periods, year] = await Promise.all([
    supabase.from("sections").select("id, name, classes(name)")
      .overrideTypes<Section[], { merge: false }>(),
    supabase.from("periods").select("id, name, starts_at, ends_at").order("starts_at"),
    supabase.from("academic_years").select("id").eq("is_current", true).maybeSingle(),
  ]);
  if (sections.error || periods.error) return <p role="alert">Could not load the timetable.</p>;
  if (!year.data) return <p>Set a current academic year first.</p>;
  const chosen = sections.data.find((s) => s.id === params.section) ?? sections.data[0];
  if (!chosen) return <p>Add a class and section first.</p>;

  const { data, error } = await supabase.from("timetable_entries")
    .select("id, day, period_id, teaching_assignments(subjects(name), teachers(profiles(full_name)))")
    .match({ section_id: chosen.id, academic_year_id: year.data.id });
  if (error) return <p role="alert">Could not load lessons.</p>;
  const lessons = data as unknown as Lesson[];
  const subjects = [...new Set(lessons.map((l) => l.teaching_assignments.subjects.name))].sort();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-6 shadow-sm">
        <h1 className="text-2xl font-extrabold">Timetable</h1>
        <div className="flex flex-wrap gap-2">
          <form className="flex gap-2">
            <select name="section" defaultValue={chosen.id} aria-label="Section"
              className="h-8 rounded-md border bg-card px-2 text-sm">
              {sections.data.map((s) => <option key={s.id} value={s.id}>{s.classes.name} {s.name}</option>)}
            </select>
            <Button type="submit">Show</Button>
          </form>
          <Link href="/timetable/setup" className={buttonVariants({ variant: "outline" })}>Setup and generate</Link>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-card p-4 shadow-sm">
        <table className="w-full min-w-[56rem] table-fixed border-separate border-spacing-2 text-sm">
          <thead>
            <tr><th className="w-28 text-left">Period</th>{days.map((d) => <th key={d} className="text-left">{d}</th>)}</tr>
          </thead>
          <tbody>
            {periods.data.map((p) => (
              <tr key={p.id}>
                <th className="text-left align-top font-semibold">
                  {p.name}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {p.starts_at.slice(0, 5)} to {p.ends_at.slice(0, 5)}
                  </span>
                </th>
                {days.map((d, i) => {
                  const lesson = lessons.find((l) => l.day === i + 1 && l.period_id === p.id);
                  if (!lesson) return <td key={d} className="rounded-xl border border-dashed" />;
                  const { subjects: subject, teachers } = lesson.teaching_assignments;
                  return (
                    <td key={d} className={`rounded-xl p-3 align-top ${colors[subjects.indexOf(subject.name) % colors.length]}`}>
                      <p className="font-bold">{subject.name}</p>
                      <p className="text-xs">{teachers.profiles.full_name}</p>
                      <details className="mt-1">
                        <summary className="cursor-pointer text-xs underline">Move</summary>
                        <ActionForm key={`${lesson.day}-${lesson.period_id}`} action={moveLesson} className="mt-1 space-y-1">
                          <input type="hidden" name="id" value={lesson.id} />
                          <select name="slot" required defaultValue="" aria-label="New time"
                            className="h-8 w-full rounded-md border bg-card px-1 text-xs">
                            <option value="" disabled>New time</option>
                            {days.flatMap((day, di) => periods.data.map((slot) => (
                              <option key={`${di}${slot.id}`} value={`${di + 1}|${slot.id}`}>{day.slice(0, 3)}, {slot.name}</option>
                            )))}
                          </select>
                          <Button type="submit" size="sm">Save</Button>
                        </ActionForm>
                      </details>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}