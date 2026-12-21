import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addClassSubject, addSubject, deleteSubject, removeClassSubject,
} from "@/features/subjects/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export default async function SubjectsPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const [subjects, classes] = await Promise.all([
    supabase.from("subjects").select("id, name, code").order("name"),
    supabase.from("classes").select("id, name, class_subjects(subject_id)").order("sort_order"),
  ]);

  if (subjects.error || classes.error) {
    return <p role="alert">Could not load subjects. Refresh to try again.</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Subjects</h1>

      <ActionForm action={addSubject} className="flex flex-wrap gap-2">
        <Input name="name" placeholder="Subject name" aria-label="Subject name" className="w-56 bg-card" required />
        <Input name="code" placeholder="Code" aria-label="Code" className="w-28 bg-card" required />
        <Button type="submit">Add subject</Button>
      </ActionForm>

      {subjects.data.length === 0 && <p className="text-muted-foreground">No subjects yet. Add your first one above.</p>}

      <div className="flex flex-wrap gap-2">
        {subjects.data.map((s) => (
          <ActionForm key={s.id} action={deleteSubject} confirmText={`Delete ${s.name}?`}>
            <input type="hidden" name="id" value={s.id} />
            <Button type="submit" variant="outline" size="sm" aria-label={`Delete ${s.name}`}>
              {s.name} ({s.code}) ×
            </Button>
          </ActionForm>
        ))}
      </div>

      <h2 className="text-lg font-semibold">Subjects by class</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {classes.data.map((c) => {
          const taken = new Set(c.class_subjects.map((l) => l.subject_id));
          return (
            <section key={c.id} className="space-y-3 rounded-lg border bg-card p-4">
              <h3 className="font-semibold">{c.name}</h3>
              <div className="flex flex-wrap gap-2">
                {subjects.data.filter((s) => taken.has(s.id)).map((s) => (
                  <ActionForm key={s.id} action={removeClassSubject}>
                    <input type="hidden" name="class_id" value={c.id} />
                    <input type="hidden" name="subject_id" value={s.id} />
                    <Button type="submit" variant="secondary" size="sm" aria-label={`Remove ${s.name} from ${c.name}`}>
                      {s.name} ×
                    </Button>
                  </ActionForm>
                ))}
              </div>
              <ActionForm action={addClassSubject} className="flex gap-2">
                <input type="hidden" name="class_id" value={c.id} />
                <select name="subject_id" required defaultValue="" aria-label={`Add subject to ${c.name}`}
                  className="h-8 flex-1 rounded-md border bg-card px-2 text-sm">
                  <option value="" disabled>Choose subject</option>
                  {subjects.data.filter((s) => !taken.has(s.id)).map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <Button type="submit" variant="outline">Add</Button>
              </ActionForm>
            </section>
          );
        })}
      </div>
    </div>
  );
}