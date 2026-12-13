import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, ClipboardList, Clock, FileQuestion, GraduationCap, Megaphone, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, StatCard, StatusBadge } from "@/components/portal/ui";
import { useLookups, usePortal } from "@/lib/portal-store";
import { attendanceKey, fmtDate, fmtDateTime, toISODate } from "@/lib/dates";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · Classynk Teacher Portal" },
      { name: "description", content: "Your classes, lessons, attendance, assessments and notifications at a glance." },
      { property: "og:title", content: "Dashboard · Classynk Teacher Portal" },
      { property: "og:description", content: "Your classes, lessons, attendance, assessments and notifications at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function Dashboard() {
  const { data } = usePortal();
  const { className, studentsIn } = useLookups();
  const now = new Date();
  const today = toISODate(now);
  const weekday = now.getDay();
  const t = data.teacher;

  const todaysLessons = data.timetable.filter((s) => s.day === weekday).sort((a, b) => a.start.localeCompare(b.start));
  const nextDay = [1, 2, 3, 4, 5].find((d) => d > weekday) ?? 1;
  const upcoming = todaysLessons.length ? todaysLessons : data.timetable.filter((s) => s.day === nextDay).sort((a, b) => a.start.localeCompare(b.start));
  const upcomingLabel = todaysLessons.length ? "Today's lessons" : `Next lessons · ${DAYS[nextDay]}`;

  const totalStudents = data.students.length;
  const markedToday = data.classes.filter((c) => data.attendance[attendanceKey(c.id, today)]).length;

  // Attendance rate over the recorded history
  let present = 0, total = 0;
  for (const rec of Object.values(data.attendance)) for (const v of Object.values(rec)) { total++; if (v === "present" || v === "late") present++; }
  const rate = total ? Math.round((present / total) * 100) : 0;

  const ungraded = data.homework.reduce((n, h) => n + h.submissions.filter((s) => s.grade === null).length, 0);
  const pendingReviews = data.assessments.filter((a) => a.resultMode === "manual" && !a.resultsReleased && a.submissions.length > 0);
  const upcomingAssessments = data.assessments.filter((a) => new Date(a.startAt) > now).sort((a, b) => a.startAt.localeCompare(b.startAt));
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-hero p-6 text-primary-foreground shadow-card sm:p-8">
        <div className="absolute -right-16 -top-16 size-64 rounded-full bg-highlight/20 blur-2xl" aria-hidden />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <p className="text-sm text-primary-foreground/70" suppressHydrationWarning>{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
            <h1 className="mt-1 text-3xl font-semibold sm:text-4xl" suppressHydrationWarning>{greeting}, {t.title} {t.lastName}</h1>
            <p className="mt-2 max-w-xl text-primary-foreground/80">
              You have {todaysLessons.length} lesson{todaysLessons.length === 1 ? "" : "s"} today, {ungraded} assignment submission{ungraded === 1 ? "" : "s"} to grade and {pendingReviews.length} result set{pendingReviews.length === 1 ? "" : "s"} waiting for release.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="bg-highlight text-highlight-foreground hover:bg-highlight/90"><Link to="/attendance">Take attendance</Link></Button>
            <Button asChild variant="outline" className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"><Link to="/assessments/new">New assessment</Link></Button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assigned classes" value={data.classes.length} hint={`${data.assignments.length} subject allocations`} icon={GraduationCap} />
        <StatCard label="Students" value={totalStudents} hint="Across all your classes" icon={Users} />
        <StatCard label="Attendance rate" value={`${rate}%`} hint={`${markedToday}/${data.classes.length} classes marked today`} icon={CalendarCheck} tone="accent" />
        <StatCard label="To grade" value={ungraded} hint="Assignment submissions" icon={ClipboardList} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title={upcomingLabel} className="lg:col-span-2" action={<Button asChild variant="ghost" size="sm"><Link to="/classes">Timetable <ArrowRight /></Link></Button>}>
          <ul className="divide-y">
            {upcoming.map((l) => (
              <li key={l.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-3">
                <span className="rounded-lg bg-secondary px-2.5 py-1.5 text-center text-xs font-semibold text-secondary-foreground"><Clock className="mx-auto mb-0.5 size-3.5" />{l.start}</span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{l.subject}</p>
                  <p className="truncate text-sm text-muted-foreground">{className(l.classId)} · {l.room}</p>
                </div>
                <span className="text-xs text-muted-foreground">{l.start}–{l.end}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Notifications">
          <ul className="space-y-3">
            {data.notifications.slice(0, 4).map((n) => (
              <li key={n.id} className="flex gap-3">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? "bg-border" : "bg-highlight"}`} />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-muted-foreground">{n.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="My classes" action={<Button asChild variant="ghost" size="sm"><Link to="/classes">View all <ArrowRight /></Link></Button>}>
          <ul className="space-y-3">
            {data.classes.map((c) => (
              <li key={c.id}>
                <Link to="/classes/$classId" params={{ classId: c.id }} className="block rounded-xl border p-3 transition-colors hover:border-highlight hover:bg-muted/50">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{c.name}</p>
                    {c.isFormClass && <StatusBadge status="pending" label="Form class" />}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{data.assignments.filter((a) => a.classId === c.id).map((a) => a.subject).join(", ")} · {studentsIn(c.id).length} students</p>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Examination activity" action={<Button asChild variant="ghost" size="sm"><Link to="/assessments">Open <ArrowRight /></Link></Button>}>
          <ul className="space-y-3">
            {upcomingAssessments.slice(0, 3).map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link to="/assessments/$assessmentId" params={{ assessmentId: a.id }} className="block truncate text-sm font-medium hover:underline">{a.title}</Link>
                  <p className="text-xs text-muted-foreground">{className(a.classId)} · {fmtDateTime(a.startAt)}</p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
            {pendingReviews.map((a) => (
              <li key={a.id} className="rounded-xl bg-secondary p-3 text-sm">
                <p className="font-medium text-secondary-foreground"><FileQuestion className="mr-1 inline size-4" />Results to release</p>
                <Link to="/assessments/$assessmentId" params={{ assessmentId: a.id }} search={{ tab: "results" }} className="text-xs text-secondary-foreground underline">{a.title} · {a.submissions.length} submissions</Link>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Pending assignments" action={<Button asChild variant="ghost" size="sm"><Link to="/assignments">Open <ArrowRight /></Link></Button>}>
          <ul className="space-y-3">
            {data.homework.filter((h) => h.status === "open").map((h) => {
              const todo = h.submissions.filter((s) => s.grade === null).length;
              return (
                <li key={h.id}>
                  <Link to="/assignments/$assignmentId" params={{ assignmentId: h.id }} className="block rounded-xl border p-3 hover:border-highlight">
                    <p className="truncate text-sm font-medium">{h.title}</p>
                    <p className="text-xs text-muted-foreground">{className(h.classId)} · due {fmtDate(h.dueAt)} · {h.submissions.length}/{studentsIn(h.classId).length} submitted · {todo} to grade</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title="School announcements">
        <div className="grid gap-4 md:grid-cols-3">
          {data.announcements.map((a) => (
            <article key={a.id} className={`rounded-xl border p-4 ${a.priority === "important" ? "border-highlight bg-secondary/60" : ""}`}>
              <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Megaphone className="size-3.5" />{a.from} · {fmtDate(a.at)}</p>
              <p className="mt-2 font-semibold">{a.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>
            </article>
          ))}
        </div>
      </Panel>
    </div>
  );
}
