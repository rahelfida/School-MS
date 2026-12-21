import { ActionForm } from "@/components/shared/action-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addYear, setCurrentYear } from "@/features/academic-years/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export default async function AcademicYearsPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: years, error } = await supabase
    .from("academic_years")
    .select("id, name, starts_on, ends_on, is_current")
    .order("starts_on", { ascending: false });

  if (error) return <p role="alert">Could not load academic years. Refresh to try again.</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Academic years</h1>

      <ActionForm action={addYear} className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-sm">Name
          <Input name="name" placeholder="2026-2027" className="bg-card" required />
        </label>
        <label className="space-y-1 text-sm">Starts
          <Input name="starts_on" type="date" className="bg-card" required />
        </label>
        <label className="space-y-1 text-sm">Ends
          <Input name="ends_on" type="date" className="bg-card" required />
        </label>
        <Button type="submit">Add year</Button>
      </ActionForm>

      {years.length === 0 && <p className="text-muted-foreground">No academic years yet. Add the current one above.</p>}

      <ul className="space-y-2">
        {years.map((y) => (
          <li key={y.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
            <div>
              <p className="font-medium">{y.name}</p>
              <p className="text-sm text-muted-foreground">{y.starts_on} to {y.ends_on}</p>
            </div>
            {y.is_current ? <Badge>Current</Badge> : (
              <ActionForm action={setCurrentYear}>
                <input type="hidden" name="id" value={y.id} />
                <Button type="submit" variant="outline" size="sm">Set as current</Button>
              </ActionForm>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}