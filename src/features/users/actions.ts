"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  full_name: z.string().trim().min(2),
  email: z.email(),
  password: z.string().min(8),
  role: z.enum(["admin", "teacher", "accountant"]),
});

export async function createUser(_: { message: string }, form: FormData) {
  await requireRole("admin");

  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Check the fields. Password needs 8+ characters." };

  const { full_name, email, password, role } = input.data;
  const admin = createAdminClient();

  const { data, error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
  });
  if (error) return { message: error.message };

  const { error: profileError } = await admin
    .from("profiles")
    .update({ full_name, role, is_active: true })
    .eq("id", data.user.id);

  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { message: "Could not save the user. Try again." };
  }

  revalidatePath("/users");
  return { message: "User added." };
}

const updateSchema = z.union([
  z.object({ id: z.uuid(), role: z.enum(["admin", "teacher", "accountant"]) }),
  z.object({ id: z.uuid(), is_active: z.enum(["true", "false"]).transform((v) => v === "true") }),
]);

export async function updateUser(form: FormData) {
  const me = await requireRole("admin");
  const { id, ...changes } = updateSchema.parse(Object.fromEntries(form));

  // Stops you from locking yourself out
  if (id === me.id) throw new Error("You cannot change your own account.");

  const { error } = await createAdminClient().from("profiles").update(changes).eq("id", id);
  if (error) throw new Error("Could not update the user.");

  revalidatePath("/users");
}