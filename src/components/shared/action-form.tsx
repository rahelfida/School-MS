"use client";
import { useActionState } from "react";

export type FormState = { message: string };

export function ActionForm({ action, children, className, confirmText }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  confirmText?: string;
}) {
  const [state, formAction, pending] = useActionState(action, { message: "" });

  return (
    <form action={formAction}
      onSubmit={(e) => { if (confirmText && !confirm(confirmText)) e.preventDefault(); }}>
      <fieldset disabled={pending} className={className}>{children}</fieldset>
      {state.message && <p role="alert" className="mt-1 text-sm text-red-700">{state.message}</p>}
    </form>
  );
}