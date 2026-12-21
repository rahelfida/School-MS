"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const classSchema = z.object({
  name: z.string().trim().min(1),
  sort_order: z.coerce.number().int().min(0),
});
const sectionSchema = z.object({ class_id: z.uuid(), name: z.string().trim().min(1) });
const deleteSchema = z.object({ table: z.enum(["classes", "sections"]), id: z.uuid() });

function finish(error: { code: string } | null): FormState {
  if (error?.code === "23505") return { message: "That name already exists." };
  if (error?.code === "23503") return { message: "It is still in use. Remove the linked records first." };
  if (error) return { message: "Could not save. Try again." };
  revalidatePath("/classes");
  return { message: "" };
}

export async function addClass(_: FormState, form: FormData) {
  await requireRole("admin");
  const input = classSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Enter a name and order number." };
  const supabase = await createClient();
  return finish((await supabase.from("classes").insert(input.data)).error);
}

export async function addSection(_: FormState, form: FormData) {
  await requireRole("admin");
  const input = sectionSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Enter a section name." };
  const supabase = await createClient();
  return finish((await supabase.from("sections").insert(input.data)).error);
}

export async function removeItem(_: FormState, form: FormData) {
  await requireRole("admin");
  const input = deleteSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Invalid request." };
  const supabase = await createClient();
  const { table, id } = input.data;
  return finish((await supabase.from(table).delete().eq("id", id)).error);
}