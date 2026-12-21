import { createClient } from "@/lib/supabase/server";

export type Lesson = {
  id: string; day: number; teacher_id: string;
  periods: { name: string; starts_at: string; ends_at: string };
  teaching_assignments: {
    subjects: { name: string };
    sections: { name: string; classes: { name: string } };
    teachers: { profiles: { full_name: string } } | null;
  };
};

// pass teacherId to get one teacher's lessons; pass day for a single day
export async function getLessons({ teacherId, day }: { teacherId?: string; day?: number }) {
  const supabase = await createClient();
  const { data: year } = await supabase
    .from("academic_years").select("id").eq("is_current", true).maybeSingle();
  if (!year) return [];

  let query = supabase.from("timetable_entries")
    .select("id, day, teacher_id, periods(name, starts_at, ends_at), teaching_assignments(subjects(name), sections(name, classes(name)), teachers(profiles(full_name)))")
    .eq("academic_year_id", year.id);
  if (teacherId) query = query.eq("teacher_id", teacherId);
  if (day) query = query.eq("day", day);

  const { data, error } = await query;
  if (error) throw new Error("Could not load the timetable.");
  return (data as unknown as Lesson[])
    .sort((a, b) => a.day - b.day || a.periods.starts_at.localeCompare(b.periods.starts_at));
}

export async function getMyTeacherId() {
  const supabase = await createClient();
  // RLS returns only the signed-in teacher's own record
  const { data } = await supabase.from("teachers").select("id").maybeSingle();
  return data?.id as string | undefined;
}