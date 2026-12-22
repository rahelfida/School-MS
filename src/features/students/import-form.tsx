"use client";
import { useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type ImportResult, processStudents } from "./import-actions";

export function ImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();

  function run(mode: "preview" | "import") {
    if (!file) return;
    const data = new FormData();
    data.set("file", file);
    data.set("mode", mode);
    start(async () => setResult(await processStudents(data)));
  }

  const ready = result?.status === "preview" && result.errors.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="file" accept=".xlsx" aria-label="Excel file"
          onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }}
          className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-4 file:py-2 file:font-semibold file:text-accent-foreground" />
        <Button type="button" disabled={!file || pending} onClick={() => run("preview")}>
          <Upload className="size-4" />{pending ? "Checking…" : "Check file"}
        </Button>
      </div>

      {result?.status === "error" && <p role="alert" className="text-sm font-medium text-red-700">{result.message}</p>}

      {result?.status === "done" && (
        <p role="status" className="rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-700">
          {result.count} students imported.
        </p>
      )}

      {result?.status === "preview" && result.errors.length > 0 && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          <p className="font-semibold">{result.errors.length} problem(s) found. Nothing was imported.</p>
          <ul className="mt-2 list-disc pl-5">
            {result.errors.slice(0, 20).map((e) => <li key={e.row}>Row {e.row}: {e.message}</li>)}
          </ul>
          {result.errors.length > 20 && <p className="mt-2">and {result.errors.length - 20} more.</p>}
        </div>
      )}

      {ready && (
        <div className="space-y-3">
          <p className="text-sm font-medium">All {result.count} rows look good. First rows:</p>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>{["Admission", "Name", "Class", "Roll"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
              </thead>
              <tbody>
                {result.sample.map((s) => (
                  <tr key={s.row} className="border-t">
                    <td className="px-3 py-2">{s.admission_no}</td>
                    <td className="px-3 py-2">{s.full_name}</td>
                    <td className="px-3 py-2">{s.class_name} {s.section_name}</td>
                    <td className="px-3 py-2">{s.roll_no || "Auto"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button type="button" disabled={pending} onClick={() => run("import")}>
            {pending ? "Importing…" : `Import ${result.count} students`}
          </Button>
        </div>
      )}
    </div>
  );
}