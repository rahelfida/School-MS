import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/shared/print-button";
import { getMySections } from "@/features/attendance/queries";
import { type Mark, type Paper, summarize } from "@/features/exams/results";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Enrollment = {
  roll_no: number; section_id: string; academic_year_id: string;
  students: { full_name: string; admission_no: string };
  sections: { name: string; class_id: string; classes: { name: string } };
  marks: Mark[];
};

export default async function ResultCard({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ exam?: string }>;
}) {
  const me = await requireRole("admin", "teacher");
  const [{ id }, { exam: examId }] = await Promise.all([params, searchParams]);
  if (!examId) notFound();
  const supabase = await createClient();

  const [{ data: exam }, { data: row }] = await Promise.all([
    supabase.from("exams").select("name, is_published, academic_year_id").eq("id", examId).maybeSingle(),
    supabase.from("enrollments")
      .select("roll_no, section_id, academic_year_id, students(full_name, admission_no), sections(name, class_id, classes(name)), marks(exam_subject_id, obtained, is_absent)")
      .eq("id", id).maybeSingle(),
  ]);
  const e = row as unknown as Enrollment | null;
  if (!exam || !e || exam.academic_year_id !== e.academic_year_id) notFound();

  const mine = await getMySections(supabase, me.role, e.academic_year_id);
  if (!mine.some((s) => s.id === e.section_id)) notFound();

  const { data: papers } = await supabase.from("exam_subjects")
    .select("id, max_marks, pass_marks, subjects(name)")
    .match({ exam_id: examId, class_id: e.sections.class_id })
    .overrideTypes<Paper[], { merge: false }>();
  const r = summarize(papers ?? [], e.marks);

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex justify-between print:hidden">
        <Link href={`/results?exam=${examId}&section=${e.section_id}`} className="text-sm underline">Back to results</Link>
        <PrintButton label="Print result card" />
      </div>
      <section className="space-y-4 rounded-lg border bg-card p-6">
        <div>
          <h1 className="text-2xl font-semibold">{exam.name} result{!exam.is_published && " (draft)"}</h1>
          <p className="text-sm text-muted-foreground">
            {e.students.full_name} ({e.students.admission_no}), {e.sections.classes.name} {e.sections.name}, roll {e.roll_no}
          </p>
        </div>
        <ul className="divide-y text-sm">
          {r.lines.map((l) => (
            <li key={l.paper.id} className="grid grid-cols-3 py-2">
              <span>{l.paper.subjects.name}</span>
              <span>{!l.mark ? "Not entered" : l.mark.is_absent ? "Absent" : l.mark.obtained} / {l.paper.max_marks}</span>
              <span className="text-right">{!l.mark ? "-" : l.passed ? "Pass" : "Fail"}</span>
            </li>
          ))}
        </ul>
        <p className="border-t pt-3 font-semibold">Total {r.total} / {r.max}, {r.percent}, {r.result}</p>
      </section>
    </div>
  );
}