"use client";
import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/features/auth/actions";

function Inactive() {
  return useSearchParams().get("error") === "inactive"
    ? <p role="alert" className="text-sm text-red-700">Your account is not active. Contact your administrator.</p>
    : null;
}

export default function LoginPage() {
  const [state, action, pending] = useActionState(signIn, { error: "" });
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <section className="hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <GraduationCap className="size-10" />
        <h2 className="max-w-md text-4xl font-semibold leading-tight">Attendance, fees and results in one place.</h2>
        <p className="opacity-80">School Management System</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <form action={action} className="w-full max-w-sm space-y-5">
          <h1 className="text-2xl font-semibold">Sign in</h1>
          <Suspense><Inactive /></Suspense>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
  {pending ? "Signing in…" : "Sign in"}
</Button>
        </form>
      </section>
    </main>
  );
}
