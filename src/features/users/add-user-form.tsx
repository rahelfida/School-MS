"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createUser } from "./actions";

export function AddUserForm() {
  const [state, action, pending] = useActionState(createUser, { message: "" });

  return (
    <form action={action} className="grid gap-3 rounded-lg border bg-card p-4 md:grid-cols-5">
      <Input name="full_name" placeholder="Full name" aria-label="Full name" required />
      <Input name="email" type="email" placeholder="Email" aria-label="Email" required />
      <Input name="password" type="password" placeholder="Temporary password"
        aria-label="Temporary password" autoComplete="new-password" minLength={8} required />
      <select name="role" aria-label="Role" defaultValue="teacher"
        className="h-8 rounded-md border bg-card px-2 text-sm">
        <option value="teacher">Teacher</option>
        <option value="accountant">Accountant</option>
        <option value="admin">Admin</option>
      </select>
      <Button type="submit" disabled={pending}>{pending ? "Adding…" : "Add user"}</Button>
      {state.message && <p role="status" className="text-sm md:col-span-5">{state.message}</p>}
    </form>
  );
}