import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "teacher" | "accountant";

export async function requireRole(...allowed: Role[]) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");
  const { data } = await supabase.from("profiles")
    .select("full_name, role, is_active").eq("id", auth.claims.sub).single();
  if (!data?.is_active) redirect("/login?error=inactive");
  const profile = data as { full_name: string; role: Role };
  if (allowed.length && !allowed.includes(profile.role)) redirect("/dashboard");
  return profile;
}
