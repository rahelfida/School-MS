"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const statusSchema = z.enum(["present", "absent", "late", "leave"]);

export async function saveAttendance(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin", "teacher");
  const input = z.object({ date: z.iso.date() }).safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Choose a valid date." };

  const rows = [];
  for (const [key, value] of form.entries()) {
    if (!key.startsWith("status_")) continue;
    const id = z.uuid().safeParse(key.slice("status_".length));
    const status = statusSchema.safeParse(value);
    if (!id.success || !status.success) return { message: "Invalid attendance data." };
    rows.push({ enrollment_id: id.data, date: input.data.date, status: status.data });
  }
  if (rows.length === 0) return { message: "There are no students to save." };

  // RLS blocks sections this user is not allowed to mark
  const supabase = await createClient();
  const { error } = await supabase
    .from("attendance").upsert(rows, { onConflict: "enrollment_id,date" });

  if (error?.code === "P0001") return { message: error.message };
  if (error) return { message: "Could not save attendance. Try again." };

  revalidatePath("/attendance");
  return { message: "Attendance saved." };
}