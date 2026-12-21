import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addTeacher, updateTeacher } from "@/features/teachers/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

type Teacher = {
  id: string; employee_no: string; phone: string; joined_on: string;
  profiles: { full_name: string; is_active: boolean };
};
type Account = { id: string; full_name: string; teachers: { id: string } | null };

export default async function TeachersPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const [teachers, accounts] = await Promise.all([
    supabase.from("teachers")
      .select("id, employee_no, phone, joined_on, profiles(full_name, is_active)")
      .order("employee_no")
      .overrideTypes<Teacher[], { merge: false }>(),
    supabase.from("profiles")
      .select("id, full_name, teachers(id)")
      .eq("role", "teacher").eq("is_active", true)
      .overrideTypes<Account[], { merge: false }>(),
  ]);

  if (teachers.error || accounts.error) {
    return <p role="alert">Could not load teachers. Refresh to try again.</p>;
  }
  const available = accounts.data.filter((a) => !a.teachers);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Teachers</h1>
      <Link href="/teachers/assignments" className="text-sm underline">Manage assignments</Link>

      <ActionForm action={addTeacher} className="grid gap-3 rounded-lg border bg-card p-4 md:grid-cols-5">
        <select name="profile_id" required defaultValue="" aria-label="User account"
          className="h-8 rounded-md border bg-card px-2 text-sm">
          <option value="" disabled>Choose user</option>
          {available.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}
        </select>
        <Input name="employee_no" placeholder="Employee no." aria-label="Employee number" required />
        <Input name="phone" type="tel" placeholder="Phone" aria-label="Phone" />
        <Input name="joined_on" type="date" aria-label="Joining date" required />
        <Button type="submit">Add teacher</Button>
      </ActionForm>

      {teachers.data.length === 0 && (
        <p className="text-muted-foreground">No teacher profiles yet. Choose a teacher account above to add one.</p>
      )}

      <ul className="space-y-3">
        {teachers.data.map((t) => (
          <li key={t.id} className="space-y-3 rounded-lg border bg-card p-4">
            <p className="font-medium">
              {t.profiles.full_name}
              {!t.profiles.is_active && <span className="text-muted-foreground"> (inactive)</span>}
            </p>
            <ActionForm key={`${t.employee_no}-${t.phone}-${t.joined_on}`}
              action={updateTeacher} className="grid gap-3 md:grid-cols-4">
              <input type="hidden" name="id" value={t.id} />
              <Input name="employee_no" defaultValue={t.employee_no} aria-label="Employee number" required />
              <Input name="phone" type="tel" defaultValue={t.phone} aria-label="Phone" />
              <Input name="joined_on" type="date" defaultValue={t.joined_on} aria-label="Joining date" required />
              <Button type="submit" variant="outline">Save</Button>
            </ActionForm>
          </li>
        ))}
      </ul>
    </div>
  );
}