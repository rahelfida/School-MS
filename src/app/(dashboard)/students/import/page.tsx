import Link from "next/link";
import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Panel } from "@/features/dashboard/widgets";
import { ImportForm } from "@/features/students/import-form";
import { requireRole } from "@/lib/auth/require-role";

export default async function ImportStudentsPage() {
  await requireRole("admin");
  return (
    <div className="max-w-3xl space-y-5">
      <div className="rounded-2xl bg-card p-6 shadow-sm">
        <Link href="/students" className="text-sm underline">Back to students</Link>
        <h1 className="mt-2 text-2xl font-extrabold">Import students from Excel</h1>
        <p className="text-sm text-muted-foreground">Students are added to the current academic year.</p>
      </div>

      <Panel title="1. Get the template">
        <p className="mb-3 text-sm text-muted-foreground">
          Fill in one student per row. Use the class and section names listed on the second sheet.
          Leave Roll No blank to number students automatically.
        </p>
        <a href="/students/import/template" className={buttonVariants({ variant: "outline" })}>
          <Download className="size-4" /> Download template
        </a>
      </Panel>

      <Panel title="2. Upload and check">
        <ImportForm />
      </Panel>
    </div>
  );
}