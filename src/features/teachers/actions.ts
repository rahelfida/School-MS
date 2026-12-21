"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const details = {
  employee_no: z.string().trim().min(1),
  phone: z.string().trim(),
  joined_on: z.iso.date(),
};
const addSchema = z.object({ profile_id: z.uuid(), ...details });
const editSchema = z.object({ id: z.uuid(), ...details });

function finish(error: { code: string } | null): FormState {
  if (error?.code === "23505") return { message: "That employee number or user is already taken." };
  if (error) return { message: "Could not save. Try again." };
  revalidatePath("/teachers");
  return { message: "" };
}

export async function addTeacher(_: FormState, form: FormData) {
  await requireRole("admin");
  const input = addSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Choose a user and fill in the employee number and joining date." };
  const supabase = await createClient();
  return finish((await supabase.from("teachers").insert(input.data)).error);
}

export async function updateTeacher(_: FormState, form: FormData) {
  await requireRole("admin");
  const input = editSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Check the fields." };
  const { id, ...changes } = input.data;
  const supabase = await createClient();
  return finish((await supabase.from("teachers").update(changes).eq("id", id)).error);
}