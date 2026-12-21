import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { AddUserForm } from "@/features/users/add-user-form";
import { Button } from "@/components/ui/button";
import { updateUser } from "@/features/users/actions";

export default async function UsersPage() {
  const me = await requireRole("admin");

  const supabase = await createClient();
  const { data: users, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active")
    .order("created_at");

  if (error) {
    return <p role="alert">Could not load users. Refresh the page to try again.</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Users</h1>
        <p className="text-muted-foreground">Staff who can sign in to the system.</p>
      </div>

      <AddUserForm />

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.full_name || "No name"}</TableCell>
                <TableCell className="capitalize">{user.role}</TableCell>
                <TableCell>
                  <Badge variant={user.is_active ? "default" : "secondary"}>
                    {user.is_active ? "Active" : "Inactive"}
                  </Badge>
                </TableCell>
                <TableCell>
  {user.id === me.id ? (
    <span className="text-sm text-muted-foreground">You</span>
  ) : (
    <div className="flex flex-wrap gap-2">
      <form action={updateUser} className="flex gap-2">
        <input type="hidden" name="id" value={user.id} />
        <select key={user.role} name="role" defaultValue={user.role} aria-label="Role"
          className="h-8 rounded-md border bg-card px-2 text-sm">
          <option value="teacher">Teacher</option>
          <option value="accountant">Accountant</option>
          <option value="admin">Admin</option>
        </select>
        <Button type="submit" variant="outline" size="sm">Save role</Button>
      </form>
      <form action={updateUser}>
        <input type="hidden" name="id" value={user.id} />
        <input type="hidden" name="is_active" value={String(!user.is_active)} />
        <Button type="submit" variant="outline" size="sm">
          {user.is_active ? "Deactivate" : "Activate"}
        </Button>
      </form>
    </div>
  )}
</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}