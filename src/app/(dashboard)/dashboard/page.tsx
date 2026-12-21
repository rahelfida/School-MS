import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Row = {
  sections: { name: string; classes: { name: string } };
  subjects?: { name: string };
};

export default async function DashboardPage() {
  const me = await requireRole();
  let classes: string[] = [];

  if (me.role === "teacher") {
    const supabase = await createClient();
    // RLS returns only this teacher's rows
    const [lead, taught] = await Promise.all([
      supabase.from("class_teachers")
        .select("sections(name, classes(name)), academic_years!inner(is_current)")
        .eq("academic_years.is_current", true)
        .overrideTypes<Row[], { merge: false }>(),
      supabase.from("teaching_assignments")
        .select("sections(name, classes(name)), subjects(name), academic_years!inner(is_current)")
        .eq("academic_years.is_current", true)
        .overrideTypes<Row[], { merge: false }>(),
    ]);
    classes = [...(lead.data ?? []), ...(taught.data ?? [])].map((r) =>
      `${r.sections.classes.name} ${r.sections.name}: ${r.subjects?.name ?? "Class teacher"}`,
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Welcome, {me.full_name}</h1>
      {me.role === "teacher" && (
        <>
          <h2 className="font-semibold">My classes</h2>
          {classes.length === 0 && <p className="text-muted-foreground">No classes assigned for the current year.</p>}
          <ul className="max-w-md space-y-2">
            {classes.map((c) => <li key={c} className="rounded-lg border bg-card p-3">{c}</li>)}
          </ul>
        </>
      )}
    </div>
  );
}