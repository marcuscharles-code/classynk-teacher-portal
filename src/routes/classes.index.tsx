import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CalendarCheck, Clock, GraduationCap, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, StatCard, StatusBadge } from "@/components/portal/ui";
import { useLookups, usePortal } from "@/lib/portal-store";
import { attendanceRate } from "@/lib/attendance";

export const Route = createFileRoute("/classes/")({
  head: () => ({
    meta: [
      { title: "My classes · Classynk Teacher Portal" },
      { name: "description", content: "View assigned classes, subjects, students, timetables and academic records." },
      { property: "og:title", content: "My classes · Classynk Teacher Portal" },
      { property: "og:description", content: "View assigned classes, subjects, students, timetables and academic records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClassesPage,
});

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function ClassesPage() {
  const { data } = usePortal();
  const { studentsIn } = useLookups();
  const lessons = data.timetable.length;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Teaching" title="My classes" description="Your assigned classes, teaching subjects, weekly lessons and student records." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Assigned classes" value={data.classes.length} hint={`${data.assignments.length} subject allocations`} icon={GraduationCap} />
        <StatCard label="Students" value={data.students.length} hint="Across your classes" icon={Users} />
        <StatCard label="Weekly lessons" value={lessons} hint="On your teaching timetable" icon={Clock} tone="accent" />
      </div>
      {data.classes.length === 0 && <EmptyState icon={Users} title="No class assigned" description="Your school admin has not assigned you a class yet." />}
      <div className="grid gap-5 xl:grid-cols-3">
        {data.classes.map((schoolClass) => {
          const subjects = data.assignments.filter((a) => a.classId === schoolClass._id);
          const classLessons = data.timetable.filter((t) => t.classId === schoolClass._id).sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
          return (
            <Panel key={schoolClass._id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="text-2xl font-semibold">{schoolClass.displayName}</h2><p className="mt-1 text-sm text-muted-foreground">{schoolClass.level}</p></div>
                {schoolClass._id === data.teacher.currentClassId && <StatusBadge status="pending" label="My class" />}
              </div>
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="size-4 text-highlight" />{schoolClass.room}</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-muted p-3"><p className="text-xs text-muted-foreground">Students</p><p className="mt-1 font-display text-2xl font-semibold">{studentsIn(schoolClass._id).length}</p></div>
                <div className="rounded-xl bg-secondary p-3"><p className="text-xs text-secondary-foreground/70">Attendance</p><p className="mt-1 font-display text-2xl font-semibold">{attendanceRate(data.attendance, schoolClass._id)}%</p></div>
              </div>
              <div className="mt-5"><p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><BookOpen className="size-3.5" />Your subjects</p><div className="flex flex-wrap gap-2">{subjects.map((a) => <span key={a.subject} className="rounded-full border px-3 py-1 text-xs font-medium">{a.subject}</span>)}</div></div>
              <div className="mt-5 flex-1"><p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><CalendarCheck className="size-3.5" />Weekly lessons</p><ul className="space-y-2">{classLessons.slice(0, 4).map((lesson) => <li key={lesson.id} className="flex items-center justify-between gap-3 text-sm"><span>{DAYS[lesson.day]} · {lesson.subject}</span><span className="shrink-0 text-xs text-muted-foreground">{lesson.start}</span></li>)}</ul></div>
              <Button asChild className="mt-6 w-full"><Link to="/classes/$classId" params={{ classId: schoolClass._id }}>Open class<ArrowRight /></Link></Button>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
