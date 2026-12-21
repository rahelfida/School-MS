"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export async function saveMarks(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin", "teacher");
  const examSubject = z.uuid().safeParse(form.get("exam_subject_id"));
  if (!examSubject.success) return { message: "Invalid request." };

  const rows = [];
  for (const [key, value] of form.entries()) {
    if (!key.startsWith("marks_")) continue;
    const id = key.slice("marks_".length);
    const absent = form.get(`absent_${id}`) === "on";
    const text = String(value).trim();
    if (!absent && text === "") continue; // not entered yet

    const obtained = absent ? null : Number(text);
    if (!z.uuid().safeParse(id).success || (obtained !== null && !(obtained >= 0))) {
      return { message: "Enter valid marks." };
    }
    rows.push({
      exam_subject_id: examSubject.data, enrollment_id: id,
      obtained, is_absent: absent,
    });
  }
  if (rows.length === 0) return { message: "Enter marks for at least one student." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("marks").upsert(rows, { onConflict: "exam_subject_id,enrollment_id" });
  if (error?.code === "P0001") return { message: error.message };
  if (error) return { message: "Could not save. The exam may be published." };

  revalidatePath("/exams/marks");
  return { message: "Marks saved." };
}