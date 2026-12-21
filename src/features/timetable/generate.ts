export type Need = { section_id: string; subject_id: string; teacher_id: string; count: number };

// tries many random arrangements and keeps the most complete one
export function generate(needs: Need[], periodIds: string[]) {
  const load = new Map<string, number>();
  needs.forEach((n) => load.set(n.teacher_id, (load.get(n.teacher_id) ?? 0) + n.count));

  let best = { entries: [] as (Omit<Need, "count"> & { day: number; period_id: string })[], missing: Infinity };
  for (let attempt = 0; attempt < 300 && best.missing > 0; attempt++) {
    const busy = new Set<string>();
    const perDay = new Map<string, number>();
    const entries: typeof best.entries = [];
    let missing = 0;

    // busiest teachers first, because they are hardest to fit
    const queue = needs
      .flatMap((n) => Array.from({ length: n.count }, () => ({ n, rank: load.get(n.teacher_id)! + Math.random() * 5 })))
      .sort((a, b) => b.rank - a.rank);

    for (const { n: { count: _, ...lesson } } of queue) {
      let pick: { day: number; period_id: string; score: number } | undefined;
      for (let day = 1; day <= 6; day++) {
        periodIds.forEach((period_id, index) => {
          const slot = `${day}-${period_id}`;
          if (busy.has(lesson.section_id + slot) || busy.has(lesson.teacher_id + slot)) return;
          // spread a subject across the week, fill earlier periods first
          const same = perDay.get(`${lesson.section_id}${lesson.subject_id}${day}`) ?? 0;
          const score = same * 100 + index + Math.random() * 3;
          if (!pick || score < pick.score) pick = { day, period_id, score };
        });
      }
      if (!pick) { missing++; continue; }
      const { day, period_id } = pick;
      busy.add(`${lesson.section_id}${day}-${period_id}`);
      busy.add(`${lesson.teacher_id}${day}-${period_id}`);
      const key = `${lesson.section_id}${lesson.subject_id}${day}`;
      perDay.set(key, (perDay.get(key) ?? 0) + 1);
      entries.push({ ...lesson, day, period_id });
    }
    if (missing < best.missing) best = { entries, missing };
  }
  return best;
}