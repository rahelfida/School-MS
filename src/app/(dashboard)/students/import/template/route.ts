import ExcelJS from "exceljs";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data: classes } = await supabase
    .from("classes").select("name, sections(name)").order("sort_order");

  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Students");
  sheet.columns = [
    { header: "Admission No", key: "a", width: 16 },
    { header: "Full Name", key: "n", width: 26 },
    { header: "Date of Birth", key: "d", width: 16, style: { numFmt: "yyyy-mm-dd" } },
    { header: "Gender", key: "g", width: 10 },
    { header: "Guardian Name", key: "gn", width: 26 },
    { header: "Guardian Phone", key: "gp", width: 18, style: { numFmt: "@" } }, // keeps leading zeros
    { header: "Class", key: "c", width: 12 },
    { header: "Section", key: "s", width: 10 },
    { header: "Roll No (optional)", key: "r", width: 18 },
  ];
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD81B64" } };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.addRow({
    a: "EXAMPLE-1", n: "Sample Student", d: new Date(Date.UTC(2015, 4, 10)), g: "male",
    gn: "Sample Guardian", gp: "03001234567", c: "Grade 1", s: "A",
  });

  const help = book.addWorksheet("Valid classes");
  help.columns = [{ header: "Class", width: 16 }, { header: "Section", width: 12 }];
  help.getRow(1).font = { bold: true };
  classes?.forEach((c) => c.sections.forEach((s) => help.addRow([c.name, s.name])));

  return new Response((await book.xlsx.writeBuffer()) as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="students-template.xlsx"',
    },
  });
}