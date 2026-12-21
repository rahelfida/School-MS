import type { Lesson } from "./queries";

export function LessonList({ lessons, showTeacher }: { lessons: Lesson[]; showTeacher?: boolean }) {
  if (!lessons.length) return <p className="text-sm text-muted-foreground">No lessons.</p>;
  return (
    <ul className="max-h-80 divide-y overflow-y-auto text-sm">
      {lessons.map((l) => {
        const { subjects, sections, teachers } = l.teaching_assignments;
        return (
          <li key={l.id} className="flex items-center gap-3 py-3">
            <span className="w-28 shrink-0 rounded-lg bg-accent px-2 py-1 text-center text-xs font-semibold text-accent-foreground">
              {l.periods.starts_at.slice(0, 5)} to {l.periods.ends_at.slice(0, 5)}
            </span>
            <span className="flex-1 font-semibold">{subjects.name}</span>
            <span className="text-right text-muted-foreground">
              {sections.classes.name} {sections.name}
              {showTeacher && teachers && `, ${teachers.profiles.full_name}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}