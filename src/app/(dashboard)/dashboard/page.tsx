import { requireRole } from "@/lib/auth/require-role";

export default async function DashboardPage() {
  const { full_name } = await requireRole();
  return (
    <>
      <h1 className="text-2xl font-semibold">Welcome, {full_name}</h1>
      <p className="mt-2 max-w-prose text-muted-foreground">Your school’s figures will appear here once students, attendance and fees are set up.</p>
    </>
  );
}
