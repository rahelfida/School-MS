import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveMarks } from "@/features/exams/marks-actions";
import { SaveForm } from "@/features/students/save-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Assignment = {
  id: string; section_id: string; subject_id: string; academic_year_id: string;
  sections: { name: string; class_id: string; classes: { name: string } };
  subjects: { name: string };
};
type Student = {
  id: string; roll_no: number; students: { full_name: string };
  marks: { obtained: number | null; is_absent: boolean }[];
};
const select = "h-8 rounded-md border bg-card px-2 text-sm";

export default async function MarksPage({ searchParams }: {
  searchParams: Promise<{ exam?: string; assignment?: string }>;
}) {
  const me = await requireRole("admin", "teacher");
  const params = await searchParams;
  const supabase = await createClient();

  // RLS returns only a teacher's own assignments
  const [exams, assigned] = await Promise.all([
    supabase.from("exams")
      .select("id, name, is_published, academic_years!inner(is_current)")
      .eq("academic_years.is_current", true).order("name"),
    supabase.from("teaching_assignments")
      .select("id, section_id, subject_id, academic_year_id, sections(name, class_id, classes(name)), subjects(name), academic_years!inner(is_current)")
      .eq("academic_years.is_current", true)
      .overrideTypes<Assignment[], { merge: false }>(),
  ]);
  if (exams.error || assigned.error) return <p role="alert">Could not load data.</p>;
  if (!exams.data.length) return <p>No exams have been created yet.</p>;
  if (!assigned.data.length) return <p>No subjects are assigned yet.</p>;

  const exam = exams.data.find((x) => x.id === params.exam) ?? exams.data[0];
  const a = assigned.data.find((x) => x.id === params.assignment) ?? assigned.data[0];

  const { data: paper } = await supabase.from("exam_subjects")
    .select("id, max_marks, pass_marks")
    .match({ exam_id: exam.id, class_id: a.sections.class_id, subject_id: a.subject_id })
    .maybeSingle();

  let students: Student[] = [];
  if (paper) {
    const { data, error } = await supabase.from("enrollments")
      .select("id, roll_no, students!inner(full_name), marks(obtained, is_absent)")
      .match({ section_id: a.section_id, academic_year_id: a.academic_year_id })
      .eq("students.status", "active")
      .eq("marks.exam_subject_id", paper.id)
      .order("roll_no")
      .overrideTypes<Student[], { merge: false }>();
    if (error) return <p role="alert">Could not load students.</p>;
    students = data;
  }
  const canEdit = me.role === "admin" || !exam.is_published;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Marks entry</h1>

      <form className="flex flex-wrap gap-2">
        <select name="exam" defaultValue={exam.id} aria-label="Exam" className={select}>
          {exams.data.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <select name="assignment" defaultValue={a.id} aria-label="Class and subject" className={select}>
          {assigned.data.map((x) => (
            <option key={x.id} value={x.id}>
              {x.sections.classes.name} {x.sections.name}: {x.subjects.name}
            </option>
          ))}
        </select>
        <Button type="submit">Show</Button>
      </form>

      {!paper ? (
        <p>Maximum marks are not set for this subject. Ask the admin.</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Maximum {paper.max_marks}, pass {paper.pass_marks}
            {exam.is_published && ". Results are published."}
          </p>
          <SaveForm key={`${exam.id}-${a.id}`} action={saveMarks} canEdit={canEdit}>
            <input type="hidden" name="exam_subject_id" value={paper.id} />
            <ul className="divide-y md:col-span-2">
              {students.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="flex-1 font-medium">{s.roll_no}. {s.students.full_name}</span>
                  <Input name={`marks_${s.id}`} type="number" step="0.01" min="0" max={paper.max_marks}
                    defaultValue={s.marks[0]?.obtained ?? ""} className="w-24"
                    aria-label={`Marks for ${s.students.full_name}`} />
                  <label className="flex items-center gap-1">
                    <input type="checkbox" name={`absent_${s.id}`} defaultChecked={s.marks[0]?.is_absent} />
                    Absent
                  </label>
                </li>
              ))}
            </ul>
          </SaveForm>
        </>
      )}
    </div>
  );
}