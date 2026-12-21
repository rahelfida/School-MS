"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const yearSchema = z.object({
  name: z.string().trim().min(4),
  starts_on: z.iso.date(),
  ends_on: z.iso.date(),
}).refine((y) => y.ends_on > y.starts_on);

export async function addYear(_: FormState, form: FormData) {
  await requireRole("admin");
  const input = yearSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Enter a name, and an end date after the start date." };

  const supabase = await createClient();
  const { error } = await supabase.from("academic_years").insert(input.data);
  if (error?.code === "23505") return { message: "That year already exists." };
  if (error) return { message: "Could not add the year. Try again." };

  revalidatePath("/academic-years");
  return { message: "" };
}

export async function setCurrentYear(_: FormState, form: FormData) {
  await requireRole("admin");
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { message: "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_current_year", { year_id: id.data });
  if (error) return { message: "Could not change the current year." };

  revalidatePath("/academic-years");
  return { message: "" };
}