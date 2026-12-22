import { createClient } from "@/lib/supabase/server";

// returns a short-lived link to the signed-in teacher's picture, or null
export async function getMyAvatarUrl() {
  const supabase = await createClient();
  // RLS returns only the signed-in teacher's own record
  const { data } = await supabase.from("teachers").select("avatar_path").maybeSingle();
  if (!data?.avatar_path) return null;
  const { data: signed } = await supabase.storage
    .from("avatars").createSignedUrl(data.avatar_path, 3600);
  return signed?.signedUrl ?? null;
}