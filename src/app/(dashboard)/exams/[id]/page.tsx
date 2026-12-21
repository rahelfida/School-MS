import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveExamSubject, setPublished } from "@/features/exams/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type ClassRow = {
  id: string; name: string;
  class_subjects: { subjects: { id: string; name: string } }[];
};

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin");
  const { id } = await params;
  const supabase = await createClient();

  const [exam, classes, saved] = await Promise.all([
    supabase.from("exams").select("id, name, is_published").eq("id", id).maybeSingle(),
    supabase.from("classes").select("id, name, class_subjects(subjects(id, name))").order("sort_order"),
    supabase.from("exam_subjects").select("class_id, subject_id, max_marks, pass_marks").eq("exam_id", id),
  ]);
  if (!exam.data) notFound();
  if (classes.error || saved.error) return <p role="alert">Could not load the exam.</p>;

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/exams" className="text-sm underline">Back to exams</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{exam.data.name}</h1>
        <ActionForm action={setPublished}
          confirmText={exam.data.is_published ? "Unpublish results?" : "Publish results? Teachers will no longer be able to edit marks."}>
          <input type="hidden" name="id" value={exam.data.id} />
          <input type="hidden" name="publish" value={String(!exam.data.is_published)} />
          <Button type="submit" variant="outline">{exam.data.is_published ? "Unpublish" : "Publish"}</Button>
        </ActionForm>
      </div>

      {(classes.data as unknown as ClassRow[]).map((c) => (
        <section key={c.id} className="space-y-3 rounded-lg border bg-card p-4">
          <h2 className="font-semibold">{c.name}</h2>
          {c.class_subjects.length === 0 && (
            <p className="text-sm text-muted-foreground">No subjects. Add them on the Subjects page.</p>
          )}
          {c.class_subjects.map(({ subjects: s }) => {
            const row = saved.data.find((r) => r.class_id === c.id && r.subject_id === s.id);
            return (
              <ActionForm key={`${s.id}-${row?.max_marks}-${row?.pass_marks}`}
                action={saveExamSubject} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="exam_id" value={id} />
                <input type="hidden" name="class_id" value={c.id} />
                <input type="hidden" name="subject_id" value={s.id} />
                <span className="w-32 text-sm font-medium">{s.name}</span>
                <label className="text-sm">Maximum
                  <Input name="max_marks" type="number" step="0.01" min="1" defaultValue={row?.max_marks} className="w-24" required />
                </label>
                <label className="text-sm">Pass
                  <Input name="pass_marks" type="number" step="0.01" min="0" defaultValue={row?.pass_marks} className="w-24" required />
                </label>
                <Button type="submit" variant="outline" size="sm">{row ? "Update" : "Save"}</Button>
              </ActionForm>
            );
          })}
        </section>
      ))}
    </div>
  );
}