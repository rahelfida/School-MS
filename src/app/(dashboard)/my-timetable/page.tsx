import { Panel } from "@/features/dashboard/widgets";
import { LessonList } from "@/features/timetable/lesson-list";
import { getLessons, getMyTeacherId } from "@/features/timetable/queries";
import { requireRole } from "@/lib/auth/require-role";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function MyTimetablePage() {
  await requireRole("teacher");
  const teacherId = await getMyTeacherId();
  if (!teacherId) return <p>Your teacher profile is not set up yet. Ask the admin.</p>;
  const lessons = await getLessons({ teacherId });

  return (
    <div className="space-y-5">
      <h1 className="rounded-2xl bg-card p-6 text-2xl font-extrabold shadow-sm">My timetable</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        {days.map((day, i) => (
          <Panel key={day} title={day}>
            <LessonList lessons={lessons.filter((l) => l.day === i + 1)} />
          </Panel>
        ))}
      </div>
    </div>
  );
}