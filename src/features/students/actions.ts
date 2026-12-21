"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const studentSchema = z.object({
  admission_no: z.string().trim().min(1),
  full_name: z.string().trim().min(2),
  dob: z.iso.date(),
  gender: z.enum(["male", "female"]),
  guardian_name: z.string().trim().min(2),
  guardian_phone: z.string().trim().min(7),
  section_id: z.uuid(),
  roll_no: z.coerce.number().int().positive(),
});

export async function admitStudent(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const input = studentSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: `Check this field: ${String(input.error.issues[0].path[0])}` };

  const d = input.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("admit_student", {
    p_admission_no: d.admission_no, p_full_name: d.full_name, p_dob: d.dob,
    p_gender: d.gender, p_guardian_name: d.guardian_name,
    p_guardian_phone: d.guardian_phone, p_section_id: d.section_id, p_roll_no: d.roll_no,
  });

  if (error?.code === "23505") return { message: "That admission number or roll number is already taken." };
  if (error) return { message: error.message.includes("academic year")
    ? "Set a current academic year first." : "Could not add the student. Try again." };

  revalidatePath("/students");
  redirect("/students");
}

const detailsSchema = studentSchema.omit({ section_id: true, roll_no: true }).extend({
  id: z.uuid(),
  status: z.enum(["active", "left", "graduated"]),
});
const enrollSchema = studentSchema.pick({ section_id: true, roll_no: true }).extend({
  student_id: z.uuid(),
});

export async function updateStudent(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const input = detailsSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Check the fields and try again." };

  const { id, ...changes } = input.data;
  const supabase = await createClient();
  const { error } = await supabase.from("students").update(changes).eq("id", id);
  if (error?.code === "23505") return { message: "That admission number is already taken." };
  if (error) return { message: "Could not save. Try again." };

  revalidatePath("/students", "layout");
  return { message: "Saved." };
}

export async function saveEnrollment(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const input = enrollSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Choose a section and roll number." };

  const supabase = await createClient();
  const { data: year } = await supabase
    .from("academic_years").select("id").eq("is_current", true).single();
  if (!year) return { message: "Set a current academic year first." };

  // updates this year's enrollment, or creates it
  const { error } = await supabase.from("enrollments").upsert(
    { ...input.data, academic_year_id: year.id },
    { onConflict: "student_id,academic_year_id" },
  );
  if (error?.code === "23505") return { message: "That roll number is already taken." };
  if (error) return { message: "Could not save. Try again." };

  revalidatePath("/students", "layout");
  return { message: "Saved." };
}