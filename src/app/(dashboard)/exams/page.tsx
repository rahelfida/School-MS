import Link from "next/link";
import { ActionForm } from "@/components/shared/action-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addExam } from "@/features/exams/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export default async function ExamsPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: exams, error } = await supabase
    .from("exams")
    .select("id, name, is_published, academic_years!inner(is_current)")
    .eq("academic_years.is_current", true)
    .order("name");
  if (error) return <p role="alert">Could not load exams.</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Exams</h1>

      <ActionForm action={addExam} className="flex gap-2">
        <Input name="name" placeholder="Exam name, e.g. Mid Term" aria-label="Exam name" className="bg-card" required />
        <Button type="submit">Add exam</Button>
      </ActionForm>

      {exams.length === 0 && <p className="text-muted-foreground">No exams yet.</p>}

      <ul className="space-y-2">
        {exams.map((x) => (
          <li key={x.id} className="flex items-center justify-between rounded-lg border bg-card p-4">
            <Link href={`/exams/${x.id}`} className="font-medium underline">{x.name}</Link>
            <Badge variant={x.is_published ? "default" : "secondary"}>
              {x.is_published ? "Published" : "Draft"}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}