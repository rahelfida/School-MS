import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addClass, addSection, removeItem } from "@/features/classes/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export default async function ClassesPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: classes, error } = await supabase
    .from("classes")
    .select("id, name, sections(id, name)")
    .order("sort_order")
    .order("name", { referencedTable: "sections" });

  if (error) return <p role="alert">Could not load classes. Refresh to try again.</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Classes and sections</h1>

      <ActionForm action={addClass} className="flex flex-wrap gap-2">
        <Input name="name" placeholder="Class name" aria-label="Class name" className="w-48 bg-card" required />
        <Input name="sort_order" type="number" min={0} placeholder="Order" aria-label="Order" className="w-24 bg-card" required />
        <Button type="submit">Add class</Button>
      </ActionForm>

      {classes.length === 0 && <p className="text-muted-foreground">No classes yet. Add your first class above.</p>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {classes.map((c) => (
          <section key={c.id} className="space-y-3 rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{c.name}</h2>
              <ActionForm action={removeItem} confirmText={`Delete ${c.name}?`}>
                <input type="hidden" name="table" value="classes" />
                <input type="hidden" name="id" value={c.id} />
                <Button type="submit" variant="ghost" size="sm">Delete</Button>
              </ActionForm>
            </div>

            <div className="flex flex-wrap gap-2">
              {c.sections.map((s) => (
                <ActionForm key={s.id} action={removeItem} confirmText={`Delete section ${s.name}?`}>
                  <input type="hidden" name="table" value="sections" />
                  <input type="hidden" name="id" value={s.id} />
                  <Button type="submit" variant="secondary" size="sm" aria-label={`Delete section ${s.name}`}>
                    {s.name} ×
                  </Button>
                </ActionForm>
              ))}
            </div>

            <ActionForm action={addSection} className="flex gap-2">
              <input type="hidden" name="class_id" value={c.id} />
              <Input name="name" placeholder="New section" aria-label={`New section for ${c.name}`} required />
              <Button type="submit" variant="outline">Add</Button>
            </ActionForm>
          </section>
        ))}
      </div>
    </div>
  );
}