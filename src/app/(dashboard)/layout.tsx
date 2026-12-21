import { Nav } from "@/components/shared/nav";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { requireRole } from "@/lib/auth/require-role";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole();
  return (
    <div className="min-h-svh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="space-y-6 border-b bg-card p-4 md:border-b-0 md:border-r">
        <p className="px-3 text-lg font-semibold text-primary">School MS</p>
        <Nav role={profile.role} />
      </aside>
      <div className="min-w-0">
        <header className="flex items-center justify-end gap-4 border-b bg-card px-6 py-3">
          <span className="text-sm">{profile.full_name} <span className="capitalize text-muted-foreground">({profile.role})</span></span>
          <form action={signOut}>
  <Button type="submit" variant="outline" size="sm">Sign out</Button>
</form>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
