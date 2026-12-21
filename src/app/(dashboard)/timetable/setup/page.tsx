import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/features/dashboard/widgets";
import { setWeekly } from "@/features/timetable/actions";
import { GenerateButton } from "@/features/timetable/generate-button";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Class = {
  id: string; name: string;
  class_subjects: { subject_id: string; periods_per_week: number; subjects: { name: string } }[];
};

export default async function TimetableSetupPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const [periods, classes] = await Promise.all([
    supabase.from("periods").select("id, name, starts_at, ends_at").order("starts_at"),
    supabase.from("classes")
      .select("id, name, class_subjects(subject_id, periods_per_week, subjects(name))").order("sort_order"),
  ]);
  if (periods.error || classes.error) return <p role="alert">Could not load the timetable setup.</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-extrabold">Timetable setup</h1>
          <p className="text-sm text-muted-foreground">Check weekly lessons, then generate.</p>
        </div>
        <GenerateButton />
      </div>

      <Panel title="Periods">
        <div className="flex flex-wrap gap-2">
          {periods.data.map((p) => (
            <span key={p.id} className="rounded-xl bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
              {p.name}: {p.starts_at.slice(0, 5)} to {p.ends_at.slice(0, 5)}
            </span>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(classes.data as unknown as Class[]).map((c) => (
          <Panel key={c.id} title={`${c.name}: lessons per week`}>
            {c.class_subjects.map((s) => (
              <ActionForm key={`${s.subject_id}-${s.periods_per_week}`} action={setWeekly}
                className="mb-2 flex items-center gap-2">
                <input type="hidden" name="class_id" value={c.id} />
                <input type="hidden" name="subject_id" value={s.subject_id} />
                <span className="flex-1 text-sm font-medium">{s.subjects.name}</span>
                <Input name="periods_per_week" type="number" min={0} max={12} className="w-20"
                  defaultValue={s.periods_per_week} aria-label={`${s.subjects.name} lessons per week`} />
                <Button type="submit" variant="outline" size="sm">Save</Button>
              </ActionForm>
            ))}
          </Panel>
        ))}
      </div>
    </div>
  );
}