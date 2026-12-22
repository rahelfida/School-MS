import { GraduationCap, LogOut, Search } from "lucide-react";
import { Nav } from "@/components/shared/nav";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { requireRole } from "@/lib/auth/require-role";
import { getMyAvatarUrl } from "@/features/teachers/avatar";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const me = await requireRole();
  const avatarUrl = me.role === "teacher" ? await getMyAvatarUrl() : null;
  const initials = me.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="min-h-svh md:grid md:grid-cols-[15rem_1fr] print:block">
      <aside className="space-y-6 bg-[#16213e] p-4 print:hidden">
        <p className="flex items-center gap-2 px-3 pt-2 text-lg font-semibold text-white">
          <GraduationCap className="size-6" /> EduPortal
        </p>
        <Nav role={me.role} />
      </aside>

      <div className="min-w-0">
        <header className="flex flex-wrap items-center gap-4 border-b bg-card px-6 py-3 print:hidden">
          <form action="/students" className="relative min-w-48 max-w-md flex-1">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <input name="q" placeholder="Search students..." aria-label="Search students"
              className="h-9 w-full rounded-lg bg-muted pl-9 pr-3 text-sm" />
          </form>
          <div className="ml-auto flex items-center gap-3">
            {avatarUrl ? (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={avatarUrl} alt="" className="size-10 rounded-full object-cover" />
) : (
  <span className="flex size-10 items-center justify-center rounded-full bg-accent font-semibold text-accent-foreground">
    {initials}
  </span>
)}
            <div className="text-sm leading-tight">
              <p className="font-semibold">{me.full_name}</p>
              <p className="capitalize text-muted-foreground">{me.role}</p>
            </div>
            <form action={signOut}>
              <Button type="submit" variant="ghost" size="sm" aria-label="Sign out">
                <LogOut className="size-4" />
              </Button>
            </form>
          </div>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}