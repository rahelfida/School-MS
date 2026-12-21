import { Panel } from "@/features/dashboard/widgets";
import { LessonList } from "./lesson-list";
import { getLessons, getMyTeacherId } from "./queries";

export async function TodaySchedule({ teacher }: { teacher: boolean }) {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Karachi", weekday: "short" })
    .format(new Date());
  const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name) + 1; // 0 = Sunday
  const teacherId = teacher ? await getMyTeacherId() : undefined;
  const lessons = day && (!teacher || teacherId) ? await getLessons({ teacherId, day }) : [];

  return (
    <Panel title="Today’s schedule">
      <LessonList lessons={lessons} showTeacher={!teacher} />
    </Panel>
  );
}