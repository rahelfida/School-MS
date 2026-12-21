"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

const structureSchema = z.object({
  class_id: z.uuid(),
  name: z.string().trim().min(2),
  amount: z.coerce.number().positive().max(99999999).multipleOf(0.01),
  frequency: z.enum(["monthly", "one_time"]),
});

export async function addStructure(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin", "accountant");
  const input = structureSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Choose a class and enter a name and a valid amount." };

  const supabase = await createClient();
  const { data: year } = await supabase
    .from("academic_years").select("id").eq("is_current", true).maybeSingle();
  if (!year) return { message: "Set a current academic year first." };

  const { error } = await supabase
    .from("fee_structures").insert({ ...input.data, academic_year_id: year.id });
  if (error?.code === "23505") return { message: "This class already has a fee with that name." };
  if (error) return { message: "Could not add the fee. Try again." };

  revalidatePath("/fees/structures");
  return { message: "" };
}

export async function deleteStructure(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin", "accountant");
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { message: "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase.from("fee_structures").delete().eq("id", id.data);
  if (error) return { message: "Could not delete the fee." };

  revalidatePath("/fees/structures");
  return { message: "" };
}

const generateSchema = z.object({
  class_id: z.uuid(),
  month: z.string().regex(/^\d{4}-\d{2}$/),
  due_date: z.iso.date(),
});

export async function generateInvoices(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin", "accountant");
  const input = generateSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Choose a class, month and due date." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("generate_invoices", {
    p_class_id: input.data.class_id,
    p_month: `${input.data.month}-01`,
    p_due_date: input.data.due_date,
  });
  if (error) return { message: error.code === "P0001" ? error.message : "Could not generate invoices." };

  revalidatePath("/fees/invoices");
  return { message: `${data} invoice(s) created.` };
}

export async function voidInvoice(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin", "accountant");
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { message: "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase.from("invoices").update({ is_void: true }).eq("id", id.data);
  if (error) return { message: error.code === "P0001" ? error.message : "Could not void the invoice." };

  revalidatePath("/fees/invoices");
  return { message: "" };
}

const paymentSchema = z.object({
  invoice_id: z.uuid(),
  amount: z.coerce.number().positive().multipleOf(0.01),
  method: z.enum(["cash", "bank", "online"]),
  paid_on: z.iso.date(),
});

export async function recordPayment(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin", "accountant");
  const input = paymentSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Enter a valid amount and date." };

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
  if (input.data.paid_on > today) return { message: "Payment date cannot be in the future." };

  const supabase = await createClient();
  const { error } = await supabase.from("payments").insert(input.data);
  if (error) return { message: error.code === "P0001" ? error.message : "Could not record the payment." };

  revalidatePath("/fees/invoices", "layout");
  return { message: "" };
}

export async function voidPayment(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("admin", "accountant");
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { message: "Invalid request." };

  const supabase = await createClient();
  const { error } = await supabase.from("payments")
    .update({ voided_at: new Date().toISOString() }).eq("id", id.data);
  if (error) return { message: "Could not void the payment." };

  revalidatePath("/fees/invoices", "layout");
  return { message: "" };
}