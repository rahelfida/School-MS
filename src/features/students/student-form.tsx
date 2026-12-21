"use client";
import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { admitStudent } from "./actions";

const field = "space-y-1 text-sm font-medium";
const select = "block h-8 w-full rounded-md border bg-card px-2 text-sm font-normal";

export function StudentForm({ sections }: { sections: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState(admitStudent, { message: "" });

  return (
    <form
      // submitting this way keeps what you typed if there is an error
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid max-w-2xl gap-4 rounded-lg border bg-card p-6 md:grid-cols-2"
    >
      <label className={field}>Admission number<Input name="admission_no" required /></label>
      <label className={field}>Full name<Input name="full_name" required /></label>
      <label className={field}>Date of birth<Input name="dob" type="date" required /></label>
      <label className={field}>Gender
        <select name="gender" className={select} required defaultValue="">
          <option value="" disabled>Select</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>
      </label>
      <label className={field}>Guardian name<Input name="guardian_name" required /></label>
      <label className={field}>Guardian phone<Input name="guardian_phone" type="tel" required /></label>
      <label className={field}>Class and section
        <select name="section_id" className={select} required defaultValue="">
          <option value="" disabled>Select</option>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
      <label className={field}>Roll number<Input name="roll_no" type="number" min={1} required /></label>

      {state.message && <p role="alert" className="text-sm text-red-700 md:col-span-2">{state.message}</p>}
      <Button type="submit" disabled={pending} className="md:col-span-2 md:w-fit">
        {pending ? "Adding…" : "Add student"}
      </Button>
    </form>
  );
}