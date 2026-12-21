"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const subjectSchema = z.object({
  name: z.string().trim().min(2),
  code: z.string().trim().min(2).toUpperCase(),
});
const linkSchema = z.object({ class_id: z.uuid(), subject_id: z.uuid() });

function finish(error: { code: string } | null): FormState {
  if (error?.code === "23505") return { message: "That already exists." };
  if (error?.code === "23503") return { message: "It is used by a class or teacher. Remove those links first." };
  if (error) return { message: "Could not save. Try again." };
  revalidatePath("/subjects");
  return { message: "" };
}

export async function addSubject(_: FormState, form: FormData) {
  await requireRole("admin");
  const input = subjectSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Enter a name and a code." };
  const supabase = await createClient();
  return finish((await supabase.from("subjects").insert(input.data)).error);
}

export async function deleteSubject(_: FormState, form: FormData) {
  await requireRole("admin");
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { message: "Invalid request." };
  const supabase = await createClient();
  return finish((await supabase.from("subjects").delete().eq("id", id.data)).error);
}

export async function addClassSubject(_: FormState, form: FormData) {
  await requireRole("admin");
  const input = linkSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Choose a subject." };
  const supabase = await createClient();
  return finish((await supabase.from("class_subjects").insert(input.data)).error);
}

export async function removeClassSubject(_: FormState, form: FormData) {
  await requireRole("admin");
  const input = linkSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Invalid request." };
  const supabase = await createClient();
  return finish((await supabase.from("class_subjects").delete().match(input.data)).error);
}