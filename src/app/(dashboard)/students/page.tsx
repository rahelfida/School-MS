import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type StudentRow = {
  id: string;
  admission_no: string;
  full_name: string;
  status: string;
  enrollments: { roll_no: number; sections: { name: string; classes: { name: string } } }[];
};

const PAGE_SIZE = 20;

export default async function StudentsPage({ searchParams }: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const me = await requireRole("admin", "accountant", "teacher");
  const params = await searchParams;
  // remove characters that have a special meaning in the filter
  const q = (params.q ?? "").replace(/[,()%\\"]/g, "").trim();
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const supabase = await createClient();
  let query = supabase
    .from("students")
    .select(
      `id, admission_no, full_name, status, enrollments${me.role === "teacher" ? "!inner" : ""}(roll_no, sections(name, classes(name)), academic_years!inner(is_current))`,
      { count: "exact" },
    )
    .eq("enrollments.academic_years.is_current", true)
    .order("full_name")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (q) query = query.or(`full_name.ilike.%${q}%,admission_no.ilike.%${q}%`);

  const { data, count, error } = await query.overrideTypes<StudentRow[], { merge: false }>();
  if (error) return <p role="alert">Could not load students. Refresh to try again.</p>;

  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const pageLink = (n: number) => `/students?${new URLSearchParams({ q, page: String(n) })}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Students</h1>
        <p className="text-muted-foreground">{count ?? 0} found</p>
      </div>

      {me.role === "admin" && (
  <div className="flex gap-2">
    <Link href="/students/new" className={buttonVariants()}>Add student</Link>
    <Link href="/students/import" className={buttonVariants({ variant: "outline" })}>Import from Excel</Link>
  </div>
)}

      <form className="flex max-w-md gap-2">
        <Input name="q" defaultValue={q} placeholder="Name or admission number"
          aria-label="Search students" className="bg-card" />
        <Button type="submit">Search</Button>
      </form>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Admission no.</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Roll no.</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((s) => {
              const e = s.enrollments[0];
              return (
                <TableRow key={s.id}>
                  <TableCell>{s.admission_no}</TableCell>
                  <TableCell className="font-medium">
  <Link href={`/students/${s.id}`} className="hover:underline">{s.full_name}</Link>
</TableCell>
                  <TableCell>{e ? `${e.sections.classes.name} ${e.sections.name}` : "Not enrolled"}</TableCell>
                  <TableCell>{e?.roll_no ?? "-"}</TableCell>
                  <TableCell><Badge variant="secondary" className="capitalize">{s.status}</Badge></TableCell>
                </TableRow>
              );
            })}
            {data.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  No students match your search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center gap-4 text-sm">
        {page > 1 && <Link href={pageLink(page - 1)} className="underline">Previous</Link>}
        <span>Page {page} of {pages}</span>
        {page < pages && <Link href={pageLink(page + 1)} className="underline">Next</Link>}
      </div>
    </div>
  );
}