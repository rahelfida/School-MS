import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addStructure, deleteStructure } from "@/features/fees/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Fee = {
  id: string; name: string; amount: number; frequency: string;
  classes: { name: string };
};
const select = "h-8 rounded-md border bg-card px-2 text-sm";

export default async function FeeStructuresPage() {
  await requireRole("admin", "accountant");
  const supabase = await createClient();
  const [classes, fees] = await Promise.all([
    supabase.from("classes").select("id, name").order("sort_order"),
    supabase.from("fee_structures")
      .select("id, name, amount, frequency, classes(name), academic_years!inner(is_current)")
      .eq("academic_years.is_current", true)
      .order("name")
      .overrideTypes<Fee[], { merge: false }>(),
  ]);

  if (classes.error || fees.error) return <p role="alert">Could not load fees. Refresh to try again.</p>;

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-semibold">Fee structures</h1>

      <ActionForm action={addStructure} className="grid gap-3 rounded-lg border bg-card p-4 md:grid-cols-5">
        <select name="class_id" required defaultValue="" aria-label="Class" className={select}>
          <option value="" disabled>Class</option>
          {classes.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Input name="name" placeholder="Fee name" aria-label="Fee name" required />
        <Input name="amount" type="number" min="0.01" step="0.01" placeholder="Amount" aria-label="Amount" required />
        <select name="frequency" aria-label="Frequency" className={select}>
          <option value="monthly">Monthly</option>
          <option value="one_time">One time</option>
        </select>
        <Button type="submit">Add fee</Button>
      </ActionForm>

      {fees.data.length === 0 && <p className="text-muted-foreground">No fees yet. Add one above.</p>}

      <ul className="space-y-2">
        {fees.data.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
            <div>
              <p className="font-medium">{f.classes.name}: {f.name}</p>
              <p className="text-sm text-muted-foreground">
                {Number(f.amount).toLocaleString("en-PK", { minimumFractionDigits: 2 })},{" "}
                {f.frequency === "monthly" ? "monthly" : "one time"}
              </p>
            </div>
            <ActionForm action={deleteStructure} confirmText={`Delete ${f.name}?`}>
              <input type="hidden" name="id" value={f.id} />
              <Button type="submit" variant="ghost" size="sm">Delete</Button>
            </ActionForm>
          </li>
        ))}
      </ul>
    </div>
  );
}