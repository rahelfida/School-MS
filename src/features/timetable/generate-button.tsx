"use client";
import { useActionState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateTimetable } from "./actions";

export function GenerateButton() {
  const [state, action, pending] = useActionState(generateTimetable, { message: "" });
  return (
    <form action={action} className="flex flex-wrap items-center gap-3"
      onSubmit={(e) => { if (!confirm("This replaces the current timetable, including manual changes. Continue?")) e.preventDefault(); }}>
      <Button type="submit" disabled={pending}><Sparkles className="size-4" />{pending ? "Generating…" : "Generate timetable"}</Button>
      {state.message && <p role="status" className="text-sm font-medium">{state.message}</p>}
    </form>
  );
}