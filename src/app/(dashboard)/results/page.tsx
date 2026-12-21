import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { getMySections } from "@/features/attendance/queries";
import { type Mark, type Paper, summarize } from "@/features/exams/results";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Student = { id: string; roll_no: number; students: { full_name: string }; marks: Mark[] };
const select = "h-8 rounded-md border bg-card px-2 text-sm";

export default async function ResultsPage({ searchParams }: {
  searchParams: Promise<{ exam?: string; section?: string }>;
}) {
  const me = await requireRole("admin", "teacher");
  const params = await searchParams;
  const supabase = await createClient();

  const { data: year } = await supabase
    .from("academic_years").select("id").eq("is_current", true).maybeSingle();
  if (!year) return <p>Set a current academic year first.</p>;

  const [{ data: exams }, sections] = await Promise.all([
    supabase.from("exams").select("id, name").eq("academic_year_id", year.id).order("name"),
    getMySections(supabase, me.role, year.id),
  ]);
  if (!exams?.length) return <p>No exams yet.</p>;
  if (!sections.length) return <p>Only admins and class teachers can view results.</p>;

  const exam = exams.find((x) => x.id === params.exam) ?? exams[0];
  const section = sections.find((s) => s.id === params.section) ?? sections[0];
  const { data: sec } = await supabase
    .from("sections").select("class_id").eq("id", section.id).single();

  const [papers, students] = await Promise.all([
    supabase.from("exam_subjects").select("id, max_marks, pass_marks, subjects(name)")
      .match({ exam_id: exam.id, class_id: sec?.class_id })
      .overrideTypes<Paper[], { merge: false }>(),
    supabase.from("enrollments")
      .select("id, roll_no, students!inner(full_name), marks(exam_subject_id, obtained, is_absent)")
      .match({ section_id: section.id, academic_year_id: year.id })
      .eq("students.status", "active").order("roll_no")
      .overrideTypes<Student[], { merge: false }>(),
  ]);
  if (papers.error || students.error) return <p role="alert">Could not load results.</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Results</h1>

      <form className="flex flex-wrap gap-2">
        <select name="exam" defaultValue={exam.id} aria-label="Exam" className={select}>
          {exams.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <select name="section" defaultValue={section.id} aria-label="Section" className={select}>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.classes.name} {s.name}</option>)}
        </select>
        <Button type="submit">Show</Button>
      </form>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              {["Roll", "Student", "Total", "Percentage", "Result"].map((h) => <TableHead key={h}>{h}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.data.map((s) => {
              const r = summarize(papers.data, s.marks);
              return (
                <TableRow key={s.id}>
                  <TableCell>{s.roll_no}</TableCell>
                  <TableCell>
                    <Link href={`/results/${s.id}?exam=${exam.id}`} className="font-medium underline">
                      {s.students.full_name}
                    </Link>
                  </TableCell>
                  <TableCell>{r.total} / {r.max}</TableCell>
                  <TableCell>{r.percent}</TableCell>
                  <TableCell>{r.result}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}