import Link from "next/link";
import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { generateInvoices, voidInvoice } from "@/features/fees/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Invoice = {
  id: string; invoice_no: number; total: number; paid: number; is_void: boolean;
  enrollments: { students: { full_name: string }; sections: { name: string; classes: { name: string } } };
};

export default async function InvoicesPage({ searchParams }: {
  searchParams: Promise<{ month?: string }>;
}) {
  await requireRole("admin", "accountant");
  const params = await searchParams;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month ?? "") ? params.month! : today.slice(0, 7);

  const supabase = await createClient();
  const [classes, invoices] = await Promise.all([
    supabase.from("classes").select("id, name").order("sort_order"),
    supabase.from("invoice_balances")
      .select("id, invoice_no, total, paid, is_void, enrollments(students(full_name), sections(name, classes(name)))")
      .eq("period", `${month}-01`)
      .order("invoice_no")
      .overrideTypes<Invoice[], { merge: false }>(),
  ]);
  if (classes.error || invoices.error) return <p role="alert">Could not load invoices.</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Invoices</h1>
        <Link href="/fees/structures" className="text-sm underline">Fee structures</Link>
      </div>

      <ActionForm action={generateInvoices} className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4">
        <select name="class_id" required defaultValue="" aria-label="Class"
          className="h-8 rounded-md border bg-card px-2 text-sm">
          <option value="" disabled>Class</option>
          {classes.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label className="text-sm">Month<Input name="month" type="month" defaultValue={month} required /></label>
        <label className="text-sm">Due date<Input name="due_date" type="date" required /></label>
        <Button type="submit">Generate invoices</Button>
      </ActionForm>

      <form className="flex gap-2">
        <Input name="month" type="month" defaultValue={month} aria-label="Show month" className="w-44 bg-card" />
        <Button type="submit" variant="outline">Show month</Button>
      </form>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              {["No.", "Student", "Class", "Total", "Paid", "Balance", "Status", ""].map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.data.map((i) => {
              const balance = Number(i.total) - Number(i.paid);
              const status = i.is_void ? "Void" : balance <= 0 ? "Paid" : Number(i.paid) > 0 ? "Partial" : "Unpaid";
              return (
                <TableRow key={i.id}>
                  <TableCell>
  <Link href={`/fees/invoices/${i.id}`} className="font-medium underline">{i.invoice_no}</Link>
</TableCell>
                  <TableCell className="font-medium">{i.enrollments.students.full_name}</TableCell>
                  <TableCell>{i.enrollments.sections.classes.name} {i.enrollments.sections.name}</TableCell>
                  <TableCell>{Number(i.total).toFixed(2)}</TableCell>
                  <TableCell>{Number(i.paid).toFixed(2)}</TableCell>
                  <TableCell>{i.is_void ? "-" : balance.toFixed(2)}</TableCell>
                  <TableCell>{status}</TableCell>
                  <TableCell>
                    {status === "Unpaid" && (
                      <ActionForm action={voidInvoice} confirmText={`Void invoice ${i.invoice_no}?`}>
                        <input type="hidden" name="id" value={i.id} />
                        <Button type="submit" variant="ghost" size="sm">Void</Button>
                      </ActionForm>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {invoices.data.length === 0 && (
              <TableRow><TableCell colSpan={8}>No invoices for this month.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}