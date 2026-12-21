import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/shared/action-form";
import { PrintButton } from "@/components/shared/print-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recordPayment, voidPayment } from "@/features/fees/actions";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Invoice = {
  id: string; invoice_no: number; period: string; due_date: string;
  total: number; paid: number; is_void: boolean;
  enrollments: {
    students: { full_name: string; admission_no: string };
    sections: { name: string; classes: { name: string } };
  };
};
const money = (n: number) => Number(n).toLocaleString("en-PK", { minimumFractionDigits: 2 });

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin", "accountant");
  const { id } = await params;
  const supabase = await createClient();

  const [invoice, items, payments] = await Promise.all([
    supabase.from("invoice_balances")
      .select("*, enrollments(students(full_name, admission_no), sections(name, classes(name)))")
      .eq("id", id).maybeSingle(),
    supabase.from("invoice_items").select("id, description, amount, discount").eq("invoice_id", id),
    supabase.from("payments").select("id, amount, method, paid_on, voided_at")
      .eq("invoice_id", id).order("paid_on"),
  ]);
  if (!invoice.data) notFound();
  if (items.error || payments.error) return <p role="alert">Could not load the invoice.</p>;

  const inv = invoice.data as unknown as Invoice;
  const { students, sections } = inv.enrollments;
  const balance = Number(inv.total) - Number(inv.paid);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex justify-between gap-3 print:hidden">
        <Link href="/fees/invoices" className="text-sm underline">Back to invoices</Link>
        <PrintButton />
      </div>

      <section className="space-y-4 rounded-lg border bg-card p-6">
        <div>
          <h1 className="text-2xl font-semibold">
            Invoice #{inv.invoice_no}{inv.is_void && " (VOID)"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {students.full_name} ({students.admission_no}), {sections.classes.name} {sections.name}
          </p>
          <p className="text-sm text-muted-foreground">Month: {inv.period.slice(0, 7)}. Due: {inv.due_date}</p>
        </div>

        <ul className="divide-y text-sm">
          {items.data.map((i) => (
            <li key={i.id} className="flex justify-between py-2">
              <span>{i.description}</span><span>{money(i.amount - i.discount)}</span>
            </li>
          ))}
        </ul>

        {payments.data.length > 0 && <h2 className="font-semibold">Payments</h2>}
        <ul className="divide-y text-sm">
          {payments.data.map((p) => (
            <li key={p.id} className={`flex items-center justify-between gap-3 py-2 ${p.voided_at ? "print:hidden" : ""}`}>
              <span className="capitalize">{p.paid_on}, {p.method}</span>
              <span className="ml-auto">
                {p.voided_at ? <s>{money(p.amount)}</s> : money(p.amount)}
              </span>
              {!p.voided_at && (
                <div className="print:hidden">
                  <ActionForm action={voidPayment} confirmText="Void this payment?">
                    <input type="hidden" name="id" value={p.id} />
                    <Button type="submit" variant="ghost" size="sm">Void</Button>
                  </ActionForm>
                </div>
              )}
            </li>
          ))}
        </ul>

        <dl className="space-y-1 border-t pt-3 text-sm">
          <div className="flex justify-between"><dt>Total</dt><dd>{money(inv.total)}</dd></div>
          <div className="flex justify-between"><dt>Paid</dt><dd>{money(inv.paid)}</dd></div>
          {!inv.is_void && (
            <div className="flex justify-between font-semibold"><dt>Balance</dt><dd>{money(balance)}</dd></div>
          )}
        </dl>
      </section>

      {!inv.is_void && balance > 0 && (
        <div className="print:hidden">
          <ActionForm key={balance} action={recordPayment} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="invoice_id" value={inv.id} />
            <label className="text-sm">Amount
              <Input name="amount" type="number" step="0.01" min="0.01" max={balance.toFixed(2)}
                defaultValue={balance.toFixed(2)} className="bg-card" required />
            </label>
            <label className="text-sm">Method
              <select name="method" className="block h-8 rounded-md border bg-card px-2">
                <option value="cash">Cash</option>
                <option value="bank">Bank</option>
                <option value="online">Online</option>
              </select>
            </label>
            <label className="text-sm">Date
              <Input name="paid_on" type="date" defaultValue={today} max={today} className="bg-card" required />
            </label>
            <Button type="submit">Record payment</Button>
          </ActionForm>
        </div>
      )}
    </div>
  );
}