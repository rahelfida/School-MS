"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { generate } from "./generate";

export async function setWeekly(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const input = z.object({
    class_id: z.uuid(), subject_id: z.uuid(),
    periods_per_week: z.coerce.number().int().min(0).max(12),
  }).safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Enter a number from 0 to 12." };

  const { periods_per_week, ...keys } = input.data;
  const supabase = await createClient();
  const { error } = await supabase.from("class_subjects").update({ periods_per_week }).match(keys);
  if (error) return { message: "Could not save." };
  revalidatePath("/timetable/setup");
  return { message: "" };
}

export async function generateTimetable(_: FormState): Promise<FormState> {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: year } = await supabase
    .from("academic_years").select("id").eq("is_current", true).maybeSingle();
  if (!year) return { message: "Set a current academic year first." };

  const [periods, weekly, assigned] = await Promise.all([
    supabase.from("periods").select("id").order("starts_at"),
    supabase.from("class_subjects").select("class_id, subject_id, periods_per_week"),
    supabase.from("teaching_assignments")
      .select("section_id, subject_id, teacher_id, sections(class_id)")
      .eq("academic_year_id", year.id),
  ]);
  if (periods.error || weekly.error || assigned.error) return { message: "Could not load data." };

  const rows = assigned.data as unknown as {
    section_id: string; subject_id: string; teacher_id: string; sections: { class_id: string };
  }[];
  const needs = rows.map(({ sections, ...a }) => ({
    ...a,
    count: weekly.data.find((w) => w.class_id === sections.class_id && w.subject_id === a.subject_id)
      ?.periods_per_week ?? 0,
  }));

  const { entries, missing } = generate(needs, periods.data.map((p) => p.id));
  if (!entries.length) return { message: "Nothing to schedule. Add periods and assign teachers first." };

  const { error } = await supabase.rpc("replace_timetable", { p_year: year.id, p_entries: entries });
  if (error) return { message: "Could not save the timetable." };
  revalidatePath("/timetable", "layout");
  return { message: `${entries.length} lessons scheduled.${missing ? ` ${missing} did not fit.` : ""}` };
}

export async function moveLesson(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin");
  const input = z.object({ id: z.uuid(), slot: z.string() }).safeParse(Object.fromEntries(form));
  const [day, period_id] = input.success ? input.data.slot.split("|") : [];
  const target = z.object({ day: z.coerce.number().int().min(1).max(6), period_id: z.uuid() })
    .safeParse({ day, period_id });
  if (!input.success || !target.success) return { message: "Choose a new time." };

  const supabase = await createClient();
  const { error } = await supabase.from("timetable_entries").update(target.data).eq("id", input.data.id);
  if (error?.message.includes("teacher_clash")) return { message: "That teacher is busy at this time." };
  if (error?.message.includes("section_clash")) return { message: "This section already has a lesson then." };
  if (error) return { message: "Could not move the lesson." };

  revalidatePath("/timetable", "layout");
  return { message: "" };
}