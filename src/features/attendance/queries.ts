import type { createClient } from "@/lib/supabase/server";

export type Section = { id: string; name: string; classes: { name: string } };

// admin gets all sections; a teacher gets only their class-teacher sections
export async function getMySections(
  supabase: Awaited<ReturnType<typeof createClient>>,
  role: string,
  yearId: string,
): Promise<Section[]> {
  if (role === "admin") {
    const { data } = await supabase.from("sections")
      .select("id, name, classes(name)")
      .overrideTypes<Section[], { merge: false }>();
    return data ?? [];
  }
  const { data } = await supabase.from("class_teachers")
    .select("sections(id, name, classes(name))")
    .eq("academic_year_id", yearId)
    .overrideTypes<{ sections: Section }[], { merge: false }>();
  return (data ?? []).map((r) => r.sections);
}