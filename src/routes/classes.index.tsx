import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Clock,
  GraduationCap,
  MapPin,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, StatCard, StatusBadge } from "@/components/portal/ui";

import { useLookups, usePortal } from "@/lib/portal-store";
import { attendanceRate } from "@/lib/attendance";
import { getMyclass } from "../../api/class.api";

export const Route = createFileRoute("/classes/")({
  head: () => ({
    meta: [
      { title: "My classes · Classynk Teacher Portal" },
      {
        name: "description",
        content: "View assigned classes, subjects, students, timetables and academic records.",
      },
      {
        property: "og:title",
        content: "My classes · Classynk Teacher Portal",
      },
      {
        property: "og:description",
        content: "View assigned classes, subjects, students, timetables and academic records.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClassesPage,
});

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type TeacherClass = {
  _id: string;
  schoolId: string;
  name: string;
  arm?: string;
  displayName: string;
  group?: string;
  academicYear?: string;
  classTeacher?: {
    teacherId: string;
    firstName: string;
    lastName: string;
    employeeId?: string;
    photoUrl?: string;
  };
  capacity?: number;
  isActive?: boolean;
};

function ClassesPage() {
  const { data } = usePortal();
  const { studentsIn } = useLookups();

  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const fetchClasses = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getMyclass();

        // Supports either an unwrapped array or an Axios/API response.
        const classList = Array.isArray(response)
          ? response
          : Array.isArray(response?.data)
            ? response.data
            : Array.isArray(response?.data?.data)
              ? response.data.data
              : [];

        if (mounted) {
          setClasses(classList);
        }
      } catch (err) {
        console.error("Failed to fetch teacher classes:", err);

        if (mounted) {
          setError("Unable to load your assigned classes. Please try again.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchClasses();

    return () => {
      mounted = false;
    };
  }, []);

  const lessons = data.timetable.length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="My classes"
        description="Your assigned classes, teaching subjects, weekly lessons and student records."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Assigned classes"
          value={classes.length}
          hint="Your assigned classes"
          icon={GraduationCap}
        />

        <StatCard
          label="Students"
          value={data.students.length}
          hint="Across your classes"
          icon={Users}
        />

        <StatCard
          label="Weekly lessons"
          value={lessons}
          hint="On your teaching timetable"
          icon={Clock}
          tone="accent"
        />
      </div>

      {loading && (
        <Panel>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Loading your assigned classes...
          </div>
        </Panel>
      )}

      {!loading && error && (
        <Panel>
          <div className="space-y-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              variant="outline"
              onClick={() => {
                setLoading(true);
                setError("");

                getMyclass()
                  .then((response) => {
                    const classList = Array.isArray(response)
                      ? response
                      : Array.isArray(response?.data)
                        ? response.data
                        : Array.isArray(response?.data?.data)
                          ? response.data.data
                          : [];

                    setClasses(classList);
                  })
                  .catch((err) => {
                    console.error("Failed to fetch teacher classes:", err);
                    setError("Unable to load your assigned classes. Please try again.");
                  })
                  .finally(() => setLoading(false));
              }}
            >
              Try again
            </Button>
          </div>
        </Panel>
      )}

      {!loading && !error && classes.length === 0 && (
        <EmptyState
          icon={Users}
          title="No class assigned"
          description="Your school admin has not assigned you a class yet."
        />
      )}

      {!loading && !error && classes.length > 0 && (
        <div className="grid gap-5 xl:grid-cols-3">
          {classes.map((schoolClass) => {
            const subjects = data.assignments.filter((a) => a.classId === schoolClass._id);

            const classLessons = data.timetable
              .filter((t) => t.classId === schoolClass._id)
              .sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));

            const isMyClass = schoolClass._id === data.teacher.currentClassId;

            return (
              <Panel key={schoolClass._id} className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-2xl font-semibold">{schoolClass.displayName}</h2>

                    <p className="mt-1 text-sm capitalize text-muted-foreground">
                      {schoolClass.group || schoolClass.name}
                      {schoolClass.academicYear ? ` · ${schoolClass.academicYear}` : ""}
                    </p>
                  </div>

                  {isMyClass && <StatusBadge status="pending" label="My class" />}
                </div>

                <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="size-4 text-highlight" />
                  {schoolClass.arm ? `Arm ${schoolClass.arm}` : "Class location not specified"}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-muted p-3">
                    <p className="text-xs text-muted-foreground">Students</p>

                    <p className="mt-1 font-display text-2xl font-semibold">
                      {studentsIn(schoolClass._id).length}
                    </p>
                  </div>

                  <div className="rounded-xl bg-secondary p-3">
                    <p className="text-xs text-secondary-foreground/70">Capacity</p>

                    <p className="mt-1 font-display text-2xl font-semibold">
                      {schoolClass.capacity ?? "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <BookOpen className="size-3.5" />
                    Your subjects
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {subjects.length > 0 ? (
                      subjects.map((a) => (
                        <span
                          key={a.subject}
                          className="rounded-full border px-3 py-1 text-xs font-medium"
                        >
                          {a.subject}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-muted-foreground">No subjects assigned</span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex-1">
                  <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <CalendarCheck className="size-3.5" />
                    Weekly lessons
                  </p>

                  {classLessons.length > 0 ? (
                    <ul className="space-y-2">
                      {classLessons.slice(0, 4).map((lesson) => (
                        <li
                          key={lesson.id}
                          className="flex items-center justify-between gap-3 text-sm"
                        >
                          <span>
                            {DAYS[lesson.day]} · {lesson.subject}
                          </span>

                          <span className="shrink-0 text-xs text-muted-foreground">
                            {lesson.start}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No lessons scheduled.</p>
                  )}
                </div>

                <Button asChild className="mt-6 w-full">
                  <Link to="/classes/$classId" params={{ classId: schoolClass._id }}>
                    Open class
                    <ArrowRight />
                  </Link>
                </Button>
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
