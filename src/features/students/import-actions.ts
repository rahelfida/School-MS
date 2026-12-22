    "use server";
import ExcelJS from "exceljs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

type Line = {
  row: number; admission_no: string; full_name: string; dob: string; gender: string;
  guardian_name: string; guardian_phone: string; class_name: string; section_name: string; roll_no: string;
};
export type ImportResult = {
  status: "preview" | "done" | "error";
  message: string;
  count: number;
  errors: { row: number; message: string }[];
  sample: Line[];
};

const fail = (message: string, errors: ImportResult["errors"] = []): ImportResult =>
  ({ status: "error", message, count: 0, errors, sample: [] });

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());

const lineSchema = z.object({
  admission_no: z.string().min(1, "Admission number is missing"),
  full_name: z.string().min(2, "Name is missing"),
  dob: z.iso.date("Date of birth must look like 2015-05-10").refine((d) => d <= today(), "Date of birth is in the future"),
  gender: z.enum(["male", "female"], { error: "Gender must be male or female" }),
  guardian_name: z.string().min(2, "Guardian name is missing"),
  guardian_phone: z.string().min(7, "Guardian phone is missing"),
  class_name: z.string().min(1, "Class is missing"),
  section_name: z.string().min(1, "Section is missing"),
  roll_no: z.string().regex(/^([1-9]\d*)?$/, "Roll number must be a positive whole number"),
});

async function readFile(file: File): Promise<Line[] | string> {
  if (!file.name.toLowerCase().endsWith(".xlsx")) return "Upload an Excel file (.xlsx).";
  if (file.size > 2 * 1024 * 1024) return "The file is larger than 2 MB.";

  const book = new ExcelJS.Workbook();
  try { await book.xlsx.load((await file.arrayBuffer()) as never); }
  catch { return "Could not read the file. Use the template."; }

  const sheet = book.getWorksheet("Students") ?? book.worksheets[0];
  if (!sheet || sheet.getRow(1).getCell(1).text.trim() !== "Admission No") {
    return "This does not look like the template. Download it again.";
  }

  const lines: Line[] = [];
  sheet.eachRow((row, n) => {
    if (n === 1) return;
    const cell = (i: number) => {
      const v = row.getCell(i).value;
      return (v instanceof Date ? v.toISOString().slice(0, 10) : row.getCell(i).text).trim();
    };
    const line = {
      row: n, admission_no: cell(1), full_name: cell(2), dob: cell(3), gender: cell(4).toLowerCase(),
      guardian_name: cell(5), guardian_phone: cell(6), class_name: cell(7), section_name: cell(8), roll_no: cell(9),
    };
    const blank = Object.entries(line).every(([k, v]) => k === "row" || v === "");
    if (!blank && !line.admission_no.toUpperCase().startsWith("EXAMPLE")) lines.push(line);
  });

  if (lines.length === 0) return "No students found in the file.";
  if (lines.length > 500) return "Import at most 500 students at a time.";
  return lines;
}

export async function processStudents(form: FormData): Promise<ImportResult> {
  await requireRole("admin");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Choose a file first.");

  const lines = await readFile(file);
  if (typeof lines === "string") return fail(lines);

  const supabase = await createClient();
  const [classes, existing] = await Promise.all([
    supabase.from("classes").select("name, sections(name)"),
    supabase.from("students").select("admission_no").in("admission_no", lines.map((l) => l.admission_no)),
  ]);
  if (classes.error || existing.error) return fail("Could not check the data. Try again.");

  const validSections = new Set(
    classes.data.flatMap((c) => c.sections.map((s) => `${c.name}|${s.name}`.toLowerCase())),
  );
  const taken = new Set(existing.data.map((s) => s.admission_no));
  const seenAdmission = new Set<string>();
  const seenRoll = new Set<string>();
  const errors: ImportResult["errors"] = [];

  for (const l of lines) {
    const parsed = lineSchema.safeParse(l);
    let problem = parsed.success ? "" : parsed.error.issues[0].message;
    if (!problem && !validSections.has(`${l.class_name}|${l.section_name}`.toLowerCase())) {
      problem = `Class "${l.class_name}" section "${l.section_name}" does not exist`;
    }
    if (!problem && taken.has(l.admission_no)) problem = "Admission number already exists";
    if (!problem && seenAdmission.has(l.admission_no)) problem = "Admission number appears twice in the file";
    const rollKey = `${l.class_name}|${l.section_name}|${l.roll_no}`.toLowerCase();
    if (!problem && l.roll_no && seenRoll.has(rollKey)) problem = "Roll number appears twice in this section";
    seenAdmission.add(l.admission_no);
    if (l.roll_no) seenRoll.add(rollKey);
    if (problem) errors.push({ row: l.row, message: problem });
  }

  if (errors.length || form.get("mode") !== "import") {
    return {
      status: "preview", count: lines.length, errors, sample: lines.slice(0, 8),
      message: errors.length ? "Fix these rows in Excel, then upload again." : "",
    };
  }

  const { data, error } = await supabase.rpc("import_students", { p_rows: lines });
  if (error) return fail(error.code === "P0001" ? error.message : "Import failed. Nothing was saved.");

  revalidatePath("/students");
  return { status: "done", count: data as number, message: "", errors: [], sample: [] };
}