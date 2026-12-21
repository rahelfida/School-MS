"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export async function addExam(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const name = z.string().trim().min(2).safeParse(form.get("name"));
  if (!name.success) return { message: "Enter an exam name." };

  const supabase = await createClient();
  const { data: year } = await supabase
    .from("academic_years").select("id").eq("is_current", true).maybeSingle();
  if (!year) return { message: "Set a current academic year first." };

  const { error } = await supabase
    .from("exams").insert({ name: name.data, academic_year_id: year.id });
  if (error?.code === "23505") return { message: "That exam already exists." };
  if (error) return { message: "Could not add the exam." };

  revalidatePath("/exams");
  return { message: "" };
}

const subjectSchema = z.object({
  exam_id: z.uuid(),
  class_id: z.uuid(),
  subject_id: z.uuid(),
  max_marks: z.coerce.number().positive().max(1000),
  pass_marks: z.coerce.number().min(0),
}).refine((v) => v.pass_marks <= v.max_marks);

export async function saveExamSubject(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const input = subjectSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Pass marks cannot be higher than maximum marks." };

  const supabase = await createClient();
  const { error } = await supabase.from("exam_subjects")
    .upsert(input.data, { onConflict: "exam_id,class_id,subject_id" });
  if (error) return { message: "Could not save." };

  revalidatePath("/exams", "layout");
  return { message: "Saved." };
}

export async function setPublished(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const input = z.object({ id: z.uuid(), publish: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase.from("exams")
    .update({ is_published: input.data.publish === "true" }).eq("id", input.data.id);
  if (error) return { message: "Could not update the exam." };

  revalidatePath("/exams", "layout");
  return { message: "" };
}