import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Clock,
  LayoutGrid,
  Loader2,
  Search,
  Table2,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import {
  EmptyState,
  FieldError,
  Initials,
  PageHeader,
  Panel,
  StatCard,
} from "@/components/portal/ui";

import { attendanceRate, studentAttendance } from "@/lib/attendance";

import { gradeFor, scoreTotal } from "@/lib/grading";

import { usePortal } from "@/lib/portal-store";
import { getClassById } from "../../api/class.api";
import type { ScoreRecord } from "@/lib/types";

export const Route = createFileRoute("/classes/$classId")({
  head: () => ({
    meta: [
      { title: "Class records · Classynk Teacher Portal" },
      {
        name: "description",
        content: "Manage class students, timetable, attendance and subject scores.",
      },
      {
        property: "og:title",
        content: "Class records · Classynk Teacher Portal",
      },
      {
        property: "og:description",
        content: "Manage class students, timetable, attendance and subject scores.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClassDetailPage,
});

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type ClassStudent = {
  _id: string;
  admissionNumber: string;
  firstName: string;
  lastName: string;
  gender: string;
  status: string;
  joinedAt?: string;
};

type ClassDetails = {
  _id: string;
  schoolId: string;
  name: string;
  arm?: string;
  displayName: string;
  group?: string;
  academicYear?: string;
  capacity?: number;
  isActive?: boolean;
  classTeacher?: {
    teacherId: string;
    firstName: string;
    lastName: string;
    employeeId?: string;
    photoUrl?: string;
  };
  students: ClassStudent[];
  activeStudentCount?: number;
  totalStudentCount?: number;
};

function ClassDetailPage() {
  const { classId } = Route.useParams();

  const { data, mutate } = usePortal();

  const navigate = useNavigate();

  const [schoolClass, setSchoolClass] = useState<ClassDetails | null>(null);

  const [classLoading, setClassLoading] = useState(true);
  const [classError, setClassError] = useState("");

  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("");

  const [scores, setScores] = useState<Record<string, ScoreRecord>>({});

  const [saving, setSaving] = useState(false);
  const [scoreError, setScoreError] = useState("");

  const [view, setView] = useState<"table" | "cards">("table");

  // Subjects still come from the existing assignments data.
  const subjects = data.assignments
    .filter((assignment) => assignment.classId === classId)
    .map((assignment) => assignment.subject);

  // Fetch class details from the backend.
  useEffect(() => {
    let mounted = true;

    const fetchClass = async () => {
      try {
        setClassLoading(true);
        setClassError("");
        setSchoolClass(null);

        const response = await getClassById(classId);

        // getClassById currently returns response.data.data.
        const result = response?.data?.data ?? response?.data ?? response;

        if (mounted) {
          setSchoolClass(result);
        }
      } catch (error) {
        console.error("Error fetching class details:", error);

        if (mounted) {
          setClassError("Unable to load this class. Please try again.");
        }
      } finally {
        if (mounted) {
          setClassLoading(false);
        }
      }
    };

    fetchClass();

    return () => {
      mounted = false;
    };
  }, [classId]);

  // Students now come from the backend class response.
  const students = schoolClass?.students ?? [];

  // Keep the selected subject valid.
  useEffect(() => {
    if (!subjects.includes(subject)) {
      setSubject(subjects[0] ?? "");
    }
  }, [classId, subjects.join("|")]);

  // Initialize score inputs using the backend student IDs.
  useEffect(() => {
    setScores(
      Object.fromEntries(
        students.map((student) => {
          const existing = data.scores.find(
            (score) => score.studentId === student._id && score.subject === subject,
          );

          return [
            student._id,
            existing
              ? { ...existing }
              : {
                  studentId: student._id,
                  subject,
                  ca1: 0,
                  ca2: 0,
                  exam: 0,
                },
          ];
        }),
      ),
    );

    setScoreError("");
  }, [data.scores, students.map((student) => student._id).join("|"), subject]);

  // Search backend students.
  const filtered = students.filter((student) =>
    `${student.firstName} ${student.lastName} ${student.admissionNumber}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  const roster = filtered.map((student) => {
    const studentScores = data.scores.filter((score) => score.studentId === student._id);

    const avg = studentScores.length
      ? Math.round(
          studentScores.reduce((sum, score) => sum + scoreTotal(score), 0) / studentScores.length,
        )
      : 0;

    return {
      student,
      avg,
      rate: studentAttendance(data.attendance, classId, student._id).rate,
    };
  });

  const classScores = data.scores.filter((score) =>
    students.some((student) => student._id === score.studentId),
  );

  const average = classScores.length
    ? Math.round(
        classScores.reduce((sum, score) => sum + scoreTotal(score), 0) / classScores.length,
      )
    : 0;

  // Timetable remains connected to existing portal data.
  const lessons = data.timetable
    .filter((timetable) => timetable.classId === classId)
    .sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));

  function updateScore(studentId: string, field: "ca1" | "ca2" | "exam", value: string) {
    setScores((all) => {
      const current = all[studentId];

      if (!current) return all;

      return {
        ...all,
        [studentId]: {
          ...current,
          [field]: value === "" ? 0 : Number(value),
        },
      };
    });
  }

  async function saveScores() {
    const rows = Object.values(scores);

    if (
      rows.some(
        (score) =>
          !Number.isFinite(score.ca1) ||
          !Number.isFinite(score.ca2) ||
          !Number.isFinite(score.exam) ||
          score.ca1 < 0 ||
          score.ca1 > 20 ||
          score.ca2 < 0 ||
          score.ca2 > 20 ||
          score.exam < 0 ||
          score.exam > 60,
      )
    ) {
      setScoreError("CA 1 and CA 2 must be 0–20; examination scores must be 0–60.");
      return;
    }

    setSaving(true);
    setScoreError("");

    try {
      await mutate(
        (d) => {
          const studentIds = new Set(students.map((student) => student._id));

          const untouched = d.scores.filter(
            (score) => !(studentIds.has(score.studentId) && score.subject === subject),
          );

          return {
            ...d,
            scores: [...untouched, ...rows.map((score) => ({ ...score }))],
          };
        },
        { success: `${subject} scores saved` },
      );
    } catch (error) {
      console.error("Error saving scores:", error);
      setScoreError("Unable to save scores. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // Loading state.
  if (classLoading) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" className="-ml-3">
          <Link to="/classes">
            <ArrowLeft />
            My classes
          </Link>
        </Button>

        <Panel>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            Loading class details...
          </div>
        </Panel>
      </div>
    );
  }

  // Error state.
  if (classError) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" className="-ml-3">
          <Link to="/classes">
            <ArrowLeft />
            My classes
          </Link>
        </Button>

        <Panel>
          <div className="space-y-4">
            <p className="text-sm text-destructive">{classError}</p>

            <Button
              variant="outline"
              onClick={() => {
                setClassLoading(true);
                setClassError("");

                getClassById(classId)
                  .then((response) => {
                    const result = response?.data?.data ?? response?.data ?? response;

                    setSchoolClass(result);
                  })
                  .catch((error) => {
                    console.error("Error fetching class details:", error);

                    setClassError("Unable to load this class. Please try again.");
                  })
                  .finally(() => setClassLoading(false));
              }}
            >
              Try again
            </Button>
          </div>
        </Panel>
      </div>
    );
  }

  // Class not found.
  if (!schoolClass) {
    return (
      <EmptyState
        icon={Users}
        title="Class not found"
        description="This class is not in your current teaching assignments."
        action={
          <Button asChild>
            <Link to="/classes">Back to my classes</Link>
          </Button>
        }
      />
    );
  }

  const activeStudentCount =
    schoolClass.activeStudentCount ??
    students.filter((student) => student.status === "active").length;

  const totalStudentCount = schoolClass.totalStudentCount ?? students.length;

  const isMyClass = schoolClass._id === data.teacher.currentClassId;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" className="-ml-3">
        <Link to="/classes">
          <ArrowLeft />
          My classes
        </Link>
      </Button>

      <PageHeader
        eyebrow={schoolClass.group || schoolClass.name}
        title={schoolClass.displayName}
        description={`${schoolClass.academicYear || "Academic year not specified"} · ${schoolClass.classTeacher ? `${schoolClass.classTeacher.firstName} ${schoolClass.classTeacher.lastName}` : "Class teacher not assigned"}`}
        actions={
          isMyClass && (
            <Button asChild variant="outline">
              <Link to="/attendance">
                <CalendarCheck />
                Mark attendance
              </Link>
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Students"
          value={activeStudentCount}
          hint={`${totalStudentCount} total students`}
          icon={Users}
        />

        <StatCard
          label="Subjects"
          value={subjects.length}
          hint={subjects.join(", ") || "No subjects assigned"}
          icon={BookOpen}
        />

        <StatCard
          label="Average score"
          value={`${average}%`}
          hint="Across recorded subjects"
          icon={CalendarCheck}
        />

        <StatCard
          label="Attendance"
          value={`${attendanceRate(data.attendance, classId)}%`}
          hint="All saved registers"
          icon={Clock}
          tone="accent"
        />
      </div>

      <Tabs defaultValue="students">
        <TabsList className="grid w-full grid-cols-3 sm:w-auto">
          <TabsTrigger value="students">Students</TabsTrigger>
          <TabsTrigger value="timetable">Timetable</TabsTrigger>
          <TabsTrigger value="scores">Score entry</TabsTrigger>
        </TabsList>

        {/* STUDENTS */}
        <TabsContent value="students" className="pt-3">
          <Panel
            title="Class register"
            action={
              <div className="flex flex-wrap items-center justify-end gap-2">
                <div className="relative w-56">
                  <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />

                  <Input
                    aria-label="Search students"
                    placeholder="Search students"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <ToggleGroup
                  type="single"
                  value={view}
                  onValueChange={(value) => value && setView(value as "table" | "cards")}
                  aria-label="Student list layout"
                >
                  <ToggleGroupItem
                    value="table"
                    aria-label="Table view"
                    className="rounded-l-lg border"
                  >
                    <Table2 className="size-4" />
                  </ToggleGroupItem>

                  <ToggleGroupItem
                    value="cards"
                    aria-label="Card view"
                    className="rounded-r-lg border"
                  >
                    <LayoutGrid className="size-4" />
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            }
          >
            {view === "table" ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Admission number</TableHead>
                      <TableHead>Gender</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Average</TableHead>
                      <TableHead className="text-right">Attendance</TableHead>
                      <TableHead className="w-10">
                        <span className="sr-only">Open</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {roster.map(({ student, avg, rate }) => (
                      <TableRow
                        key={student._id}
                        className="cursor-pointer transition-colors hover:bg-muted/40"
                        onClick={() =>
                          navigate({
                            to: "/students/$studentId",
                            params: {
                              studentId: student._id,
                            },
                          })
                        }
                      >
                        <TableCell className="min-w-44">
                          <div className="flex items-center gap-3">
                            <Initials name={`${student.firstName} ${student.lastName}`} />

                            <span className="font-medium">
                              {student.firstName} {student.lastName}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="text-muted-foreground">
                          {student.admissionNumber}
                        </TableCell>

                        <TableCell className="capitalize text-muted-foreground">
                          {student.gender}
                        </TableCell>

                        <TableCell>
                          <span className="text-xs font-medium capitalize text-muted-foreground">
                            {student.status}
                          </span>
                        </TableCell>

                        <TableCell className="text-right font-semibold">{avg}%</TableCell>

                        <TableCell className="text-right font-semibold">{rate}%</TableCell>

                        <TableCell>
                          <ArrowRight className="size-4 text-muted-foreground" />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {roster.map(({ student, avg, rate }) => (
                  <Link
                    key={student._id}
                    to="/students/$studentId"
                    params={{ studentId: student._id }}
                    className="group flex items-center gap-3 rounded-xl border p-4 transition-colors hover:border-highlight hover:bg-muted/40"
                  >
                    <Initials name={`${student.firstName} ${student.lastName}`} />

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {student.firstName} {student.lastName}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {student.admissionNumber} · {student.gender}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Average {avg}% · Attendance {rate}%
                      </p>

                      <p className="mt-1 text-xs capitalize text-muted-foreground">
                        {student.status}
                      </p>
                    </div>

                    <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                  </Link>
                ))}
              </div>
            )}

            {filtered.length === 0 && (
              <EmptyState
                icon={Search}
                title="No matching students"
                description="Try a different name or admission number."
              />
            )}
          </Panel>
        </TabsContent>

        {/* TIMETABLE */}
        <TabsContent value="timetable" className="pt-3">
          <Panel title="Weekly teaching timetable">
            <div className="grid gap-4 md:grid-cols-5">
              {[1, 2, 3, 4, 5].map((day) => (
                <div key={day} className="rounded-xl border p-4">
                  <h3 className="font-semibold">{DAYS[day]}</h3>

                  <div className="mt-3 space-y-3">
                    {lessons
                      .filter((lesson) => lesson.day === day)
                      .map((lesson) => (
                        <div key={lesson.id} className="rounded-lg bg-muted p-3">
                          <p className="text-sm font-medium">{lesson.subject}</p>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {lesson.start}–{lesson.end}
                          </p>

                          <p className="text-xs text-muted-foreground">{lesson.room}</p>
                        </div>
                      ))}

                    {!lessons.some((lesson) => lesson.day === day) && (
                      <p className="text-sm text-muted-foreground">No lessons</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </TabsContent>

        {/* SCORE ENTRY */}
        <TabsContent value="scores" className="pt-3">
          <Panel
            title="Continuous assessment & examination scores"
            action={
              <Select value={subject} onValueChange={setSubject} disabled={subjects.length === 0}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>

                <SelectContent>
                  {subjects.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          >
            <p className="mb-4 text-sm text-muted-foreground">
              Enter CA scores out of 20 each and examination scores out of 60.
            </p>

            {students.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No students available"
                description="Students assigned to this class will appear here."
              />
            ) : subjects.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No subjects assigned"
                description="No subject allocations were found for this class."
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>CA 1 / 20</TableHead>
                        <TableHead>CA 2 / 20</TableHead>
                        <TableHead>Exam / 60</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead>Grade</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {students.map((student) => {
                        const score = scores[student._id];

                        if (!score) return null;

                        const total = scoreTotal(score);

                        return (
                          <TableRow key={student._id}>
                            <TableCell className="min-w-44 font-medium">
                              {student.firstName} {student.lastName}
                            </TableCell>

                            {(["ca1", "ca2", "exam"] as const).map((field) => (
                              <TableCell key={field}>
                                <Input
                                  aria-label={`${field} for ${student.firstName}`}
                                  type="number"
                                  min={0}
                                  max={field === "exam" ? 60 : 20}
                                  value={score[field]}
                                  onChange={(e) => updateScore(student._id, field, e.target.value)}
                                  className="w-24"
                                />
                              </TableCell>
                            ))}

                            <TableCell className="text-right font-semibold">{total}</TableCell>

                            <TableCell>{gradeFor(total).grade}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                <div className="mt-5 flex items-center justify-between gap-4 border-t pt-4">
                  <FieldError message={scoreError} />

                  <Button onClick={saveScores} disabled={saving || !subject}>
                    {saving && <Loader2 className="animate-spin" />}
                    Save scores
                  </Button>
                </div>
              </>
            )}
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
