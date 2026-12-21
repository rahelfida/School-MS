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