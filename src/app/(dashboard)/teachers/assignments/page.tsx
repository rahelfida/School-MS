import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { assignTeacher } from "@/features/teachers/assign-actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const select = "h-8 rounded-md border bg-card px-2 text-sm";

export default async function AssignmentsPage({ searchParams }: {
  searchParams: Promise<{ section?: string }>;
}) {
  await requireRole("admin");
  const { section } = await searchParams;
  const supabase = await createClient();

  const [{ data: classes }, { data: teachers }, { data: year }] = await Promise.all([
    supabase.from("classes")
      .select("name, sections(id, name), class_subjects(subjects(id, name))").order("sort_order"),
    supabase.from("teachers").select("id, profiles(full_name)")
      .overrideTypes<{ id: string; profiles: { full_name: string } }[], { merge: false }>(),
    supabase.from("academic_years").select("id, name").eq("is_current", true).maybeSingle(),
  ]);
  if (!year) return <p role="alert">Set a current academic year first.</p>;

  const sections = (classes ?? []).flatMap((c) => c.sections.map((s) => ({
    id: s.id, label: `${c.name} ${s.name}`,
    subjects: c.class_subjects.flatMap((l) => l.subjects),
  })));
  const chosen = sections.find((s) => s.id === section);

  let rows: { subjectId?: string; label: string; teacherId: string }[] = [];
  if (chosen) {
    const match = { section_id: chosen.id, academic_year_id: year.id };
    const [lead, taught] = await Promise.all([
      supabase.from("class_teachers").select("teacher_id").match(match).maybeSingle(),
      supabase.from("teaching_assignments").select("subject_id, teacher_id").match(match),
    ]);
    rows = [
      { label: "Class teacher", teacherId: lead.data?.teacher_id ?? "" },
      ...chosen.subjects.map((s) => ({
        subjectId: s.id, label: s.name,
        teacherId: taught.data?.find((t) => t.subject_id === s.id)?.teacher_id ?? "",
      })),
    ];
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Teacher assignments</h1>
        <p className="text-muted-foreground">{year.name}</p>
      </div>

      <form className="flex gap-2">
        <select name="section" defaultValue={section ?? ""} required aria-label="Section" className={select}>
          <option value="" disabled>Choose section</option>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <Button type="submit">Show</Button>
      </form>

      {chosen && rows.map((r) => (
        <ActionForm key={`${chosen.id}-${r.subjectId}-${r.teacherId}`} action={assignTeacher}
          className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
          <input type="hidden" name="section_id" value={chosen.id} />
          {r.subjectId && <input type="hidden" name="subject_id" value={r.subjectId} />}
          <span className="w-36 text-sm font-medium">{r.label}</span>
          <select name="teacher_id" defaultValue={r.teacherId} aria-label={`Teacher for ${r.label}`} className={select}>
            <option value="">Not assigned</option>
            {teachers?.map((t) => <option key={t.id} value={t.id}>{t.profiles.full_name}</option>)}
          </select>
          <Button type="submit" variant="outline" size="sm">Save</Button>
        </ActionForm>
      ))}
    </div>
  );
}