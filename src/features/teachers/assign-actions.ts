"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  section_id: z.uuid(),
  subject_id: z.uuid().optional(), // missing means class teacher
  teacher_id: z.union([z.uuid(), z.literal("")]),
});

export async function assignTeacher(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const input = schema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Invalid request." };

  const supabase = await createClient();
  const { data: year } = await supabase
    .from("academic_years").select("id").eq("is_current", true).single();
  if (!year) return { message: "Set a current academic year first." };

  const { section_id, subject_id, teacher_id } = input.data;
  const table = subject_id ? "teaching_assignments" : "class_teachers";
  const keys = { academic_year_id: year.id, section_id, ...(subject_id && { subject_id }) };

  const { error } = teacher_id
    ? await supabase.from(table).upsert(
        { ...keys, teacher_id },
        { onConflict: Object.keys(keys).join(",") },
      )
    : await supabase.from(table).delete().match(keys);

  if (error) return { message: "Could not save. Try again." };
  revalidatePath("/teachers/assignments");
  return { message: "" };
}