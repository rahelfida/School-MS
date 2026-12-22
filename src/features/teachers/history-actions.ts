"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { getMyTeacherId } from "@/features/timetable/queries";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const year = z.coerce.number().int().min(1950).max(new Date().getFullYear() + 1);
const text = z.string().trim().min(2).max(120);

const educationSchema = z.object({
  id: z.uuid().optional(),
  degree: text, institution: text, year_completed: year,
});
const experienceSchema = z.object({
  id: z.uuid().optional(),
  organization: text, position: text, start_year: year,
  end_year: z.union([z.literal("").transform(() => null), year]), // blank means current job
}).refine((v) => v.end_year === null || v.end_year >= v.start_year);

type Table = "teacher_education" | "teacher_experience";

async function save(table: Table, values: { id?: string } & Record<string, unknown>): Promise<FormState> {
  await requireRole("teacher");
  const teacherId = await getMyTeacherId();
  if (!teacherId) return { message: "Your teacher profile is not set up yet." };

  const { id, ...fields } = values;
  const supabase = await createClient();
  // RLS only lets a teacher change their own rows
  const { error } = id
    ? await supabase.from(table).update(fields).eq("id", id)
    : await supabase.from(table).insert({ ...fields, teacher_id: teacherId });
  if (error) return { message: "Could not save. Try again." };

  revalidatePath("/my-profile");
  return { message: "" };
}

export async function saveEducation(_: FormState, form: FormData) {
  const input = educationSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Fill in the degree, institution and a valid year." };
  return save("teacher_education", input.data);
}

export async function saveExperience(_: FormState, form: FormData) {
  const input = experienceSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Fill in all fields. The end year cannot be before the start year." };
  return save("teacher_experience", input.data);
}

export async function deleteEntry(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("teacher");
  const input = z.object({
    table: z.enum(["teacher_education", "teacher_experience"]),
    id: z.uuid(),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase.from(input.data.table).delete().eq("id", input.data.id);
  if (error) return { message: "Could not delete." };

  revalidatePath("/my-profile");
  return { message: "" };
}