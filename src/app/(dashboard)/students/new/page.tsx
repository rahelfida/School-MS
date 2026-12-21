import { StudentForm } from "@/features/students/student-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export default async function NewStudentPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("name, sections(id, name)")
    .order("sort_order");

  if (error) return <p role="alert">Could not load classes. Refresh to try again.</p>;

  const sections = data.flatMap((c) =>
    c.sections.map((s) => ({ id: s.id, label: `${c.name} ${s.name}` })),
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Add student</h1>
      <StudentForm sections={sections} />
    </div>
  );
}