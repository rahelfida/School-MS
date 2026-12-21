import Link from "next/link";
import { notFound } from "next/navigation";
import { Input } from "@/components/ui/input";
import { saveEnrollment, updateStudent } from "@/features/students/actions";
import { SaveForm } from "@/features/students/save-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const field = "space-y-1 text-sm font-medium";
const select = "block h-8 w-full rounded-md border bg-card px-2 text-sm font-normal";

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireRole("admin", "accountant", "teacher");
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: s }, { data: year }, { data: classes }] = await Promise.all([
    supabase.from("students")
      .select("*, enrollments(section_id, roll_no, academic_year_id)").eq("id", id).single(),
    supabase.from("academic_years").select("id, name").eq("is_current", true).maybeSingle(),
    supabase.from("classes").select("name, sections(id, name)").order("sort_order"),
  ]);
  if (!s) notFound();

  const current = s.enrollments.find(
    (e: { academic_year_id: string }) => e.academic_year_id === year?.id,
  );
  const canEdit = me.role === "admin";

  return (
    <div className="space-y-6">
      <div>
        <Link href="/students" className="text-sm underline">Back to students</Link>
        <h1 className="mt-2 text-2xl font-semibold">{s.full_name}</h1>
      </div>

      <h2 className="font-semibold">Personal details</h2>
      <SaveForm action={updateStudent} canEdit={canEdit}>
        <input type="hidden" name="id" value={s.id} />
        <label className={field}>Admission number<Input name="admission_no" defaultValue={s.admission_no} required /></label>
        <label className={field}>Full name<Input name="full_name" defaultValue={s.full_name} required /></label>
        <label className={field}>Date of birth<Input name="dob" type="date" defaultValue={s.dob} required /></label>
        <label className={field}>Gender
          <select name="gender" defaultValue={s.gender} className={select}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
        <label className={field}>Guardian name<Input name="guardian_name" defaultValue={s.guardian_name} required /></label>
        <label className={field}>Guardian phone<Input name="guardian_phone" defaultValue={s.guardian_phone} required /></label>
        <label className={field}>Status
          <select name="status" defaultValue={s.status} className={select}>
            <option value="active">Active</option>
            <option value="left">Left</option>
            <option value="graduated">Graduated</option>
          </select>
        </label>
      </SaveForm>

      <h2 className="font-semibold">Class for {year?.name ?? "the current year"}</h2>
      <SaveForm action={saveEnrollment} canEdit={canEdit}>
        <input type="hidden" name="student_id" value={s.id} />
        <label className={field}>Class and section
          <select name="section_id" defaultValue={current?.section_id ?? ""} className={select} required>
            <option value="" disabled>Select</option>
            {classes?.flatMap((c) => c.sections.map((sec) => (
              <option key={sec.id} value={sec.id}>{c.name} {sec.name}</option>
            )))}
          </select>
        </label>
        <label className={field}>Roll number<Input name="roll_no" type="number" min={1} defaultValue={current?.roll_no} required /></label>
      </SaveForm>
    </div>
  );
}