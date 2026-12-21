"use client";
import { startTransition, useActionState } from "react";
import type { FormState } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";

export function SaveForm({ action, canEdit, children }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  canEdit: boolean;
  children: React.ReactNode;
}) {
  const [state, run, pending] = useActionState(action, { message: "" });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => run(data));
      }}
      className="max-w-2xl space-y-4 rounded-lg border bg-card p-6"
    >
      <fieldset disabled={!canEdit || pending} className="grid gap-4 md:grid-cols-2">{children}</fieldset>
      {state.message && <p role="status" className="text-sm">{state.message}</p>}
      {canEdit && <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>}
    </form>
  );
}