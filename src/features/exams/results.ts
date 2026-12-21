export type Paper = { id: string; max_marks: number; pass_marks: number; subjects: { name: string } };
export type Mark = { exam_subject_id: string; obtained: number | null; is_absent: boolean };

export function summarize(papers: Paper[], marks: Mark[]) {
  const lines = papers.map((p) => {
    const mark = marks.find((m) => m.exam_subject_id === p.id);
    const passed = !!mark && !mark.is_absent && Number(mark.obtained) >= Number(p.pass_marks);
    return { paper: p, mark, passed };
  });
  const total = lines.reduce((sum, l) => sum + Number(l.mark?.obtained ?? 0), 0);
  const max = papers.reduce((sum, p) => sum + Number(p.max_marks), 0);
  const complete = papers.length > 0 && lines.every((l) => l.mark);
  const result = !complete ? "Incomplete" : lines.every((l) => l.passed) ? "Pass" : "Fail";
  const percent = complete ? ((total / max) * 100).toFixed(1) + "%" : "-";
  return { lines, total, max, percent, result };
}