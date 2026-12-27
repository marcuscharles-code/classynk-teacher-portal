import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  User,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  EmptyState,
  Initials,
  PageHeader,
  Panel,
  StatCard,
  StatusBadge,
} from "@/components/portal/ui";
import { canViewStudentInAssignedClass } from "@/lib/class-access";
import { studentAttendance } from "@/lib/attendance";
import { fmtDate, fmtDateTime } from "@/lib/dates";
import { finalScore, gradeFor, scoreTotal, studentCanSeeScore, totalMarks } from "@/lib/grading";
import { usePortal } from "@/lib/portal-store";
import {
  getClassById,
  getMyclass,
  getStudentById,
  type ApiStudentProfile,
} from "../../api/class.api";

export const Route = createFileRoute("/students/$studentId")({
  head: () => ({
    meta: [
      { title: "Student profile · Classynk Teacher Portal" },
      {
        name: "description",
        content:
          "Student profile, academic performance, assessment history and attendance records.",
      },
      { property: "og:title", content: "Student profile · Classynk Teacher Portal" },
      {
        property: "og:description",
        content:
          "Student profile, academic performance, assessment history and attendance records.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudentProfilePage,
});

type ApiRecord = Record<string, unknown>;

class StudentUnavailableError extends Error {}

function asRecord(value: unknown): ApiRecord | null {
  return typeof value === "object" && value !== null ? (value as ApiRecord) : null;
}

function responseArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  const outer = asRecord(value);
  const first = outer?.["data"];
  if (Array.isArray(first)) return first;
  const nested = asRecord(first);
  const second = nested?.["data"];
  return Array.isArray(second) ? second : [];
}

function assignedClassIds(value: unknown): string[] {
  return responseArray(value).flatMap((item) => {
    const record = asRecord(item);
    const id = record?.["_id"];
    return typeof id === "string" && record?.["isActive"] !== false ? [id] : [];
  });
}

function classDetailsRecord(value: unknown): ApiRecord | null {
  let current = value;
  for (let depth = 0; depth < 3; depth += 1) {
    const record = asRecord(current);
    if (!record) return null;
    if (typeof record["_id"] === "string") return record;
    current = record["data"];
  }
  return null;
}

function displayDate(value?: string | null): string {
  return value && Number.isFinite(Date.parse(value)) ? fmtDate(value) : "—";
}

function displayDateTime(value?: string | null): string {
  return value && Number.isFinite(Date.parse(value)) ? fmtDateTime(value) : "—";
}

function Detail({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium">{value || "—"}</dd>
    </div>
  );
}

function StudentProfilePage() {
  const { studentId } = Route.useParams();
  const { data, mutate, auth } = usePortal();
  const demoStudent = data.students.find((item) => item._id === studentId);
  const [student, setStudent] = useState<ApiStudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadIssue, setLoadIssue] = useState<"not-found" | "error" | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [notes, setNotes] = useState(demoStudent?.notes ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => setNotes(demoStudent?.notes ?? ""), [demoStudent?.notes, studentId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadIssue(null);
    setStudent(null);

    const loadStudent = async () => {
      try {
        const [profile, classesResponse] = await Promise.all([
          getStudentById(studentId),
          getMyclass(),
        ]);
        if (!profile.currentClassId || profile.isGraduated) throw new StudentUnavailableError();

        const assignedIds = assignedClassIds(classesResponse);
        if (!assignedIds.includes(profile.currentClassId)) throw new StudentUnavailableError();

        const classRecord = classDetailsRecord(await getClassById(profile.currentClassId));
        const rawRoster = classRecord?.["students"];
        const roster = Array.isArray(rawRoster)
          ? rawRoster.flatMap((item) => {
              const record = asRecord(item);
              if (!record) return [];
              return [
                {
                  ...(typeof record["_id"] === "string" ? { _id: record["_id"] } : {}),
                  ...(typeof record["studentId"] === "string"
                    ? { studentId: record["studentId"] }
                    : {}),
                  ...(typeof record["status"] === "string" ? { status: record["status"] } : {}),
                },
              ];
            })
          : [];

        if (
          !classRecord ||
          !canViewStudentInAssignedClass(
            profile._id,
            profile.currentClassId,
            assignedIds,
            classRecord["isActive"] === true,
            roster,
          )
        ) {
          throw new StudentUnavailableError();
        }

        if (active) setStudent(profile);
      } catch (error) {
        if (!active) return;
        const status = asRecord(error)?.["status"];
        setLoadIssue(
          error instanceof StudentUnavailableError || status === 404 ? "not-found" : "error",
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadStudent();
    return () => {
      active = false;
    };
  }, [studentId, reloadKey, auth?.user.id]);

  async function saveNotes() {
    if (!demoStudent || notes.length > 1000) return;
    setSaving(true);
    try {
      await mutate(
        (current) => ({
          ...current,
          students: current.students.map((item) =>
            item._id === studentId ? { ...item, notes: notes.trim() } : item,
          ),
        }),
        { success: "Student notes saved" },
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" className="-ml-3">
          <Link to="/classes">
            <ArrowLeft />
            My classes
          </Link>
        </Button>
        <Panel>
          <div role="status" className="flex items-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            Loading student profile…
          </div>
        </Panel>
      </div>
    );
  }

  if (loadIssue || !student) {
    const unavailable = loadIssue === "not-found";
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" className="-ml-3">
          <Link to="/classes">
            <ArrowLeft />
            My classes
          </Link>
        </Button>
        <EmptyState
          icon={unavailable ? User : AlertCircle}
          title={unavailable ? "Student not found" : "Student profile could not be loaded"}
          description={
            unavailable
              ? "This student is unavailable in your active assigned classes."
              : "Check your connection and try again."
          }
          action={
            unavailable ? undefined : (
              <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
                <RefreshCw />
                Try again
              </Button>
            )
          }
        />
      </div>
    );
  }

  const className =
    student.currentClass?.displayName || student.currentClass?.name || student.currentClassId;
  const scores = data.scores.filter((score) => score.studentId === student._id);
  const average = scores.length
    ? Math.round(scores.reduce((sum, score) => sum + scoreTotal(score), 0) / scores.length)
    : null;
  const attendance = studentAttendance(data.attendance, student.currentClassId, student._id);
  const assessmentRecords = data.assessments.flatMap((assessment) => {
    const submission = assessment.submissions.find((item) => item.studentId === student._id);
    return submission ? [{ assessment, submission }] : [];
  });
  const assignmentRecords = data.homework
    .filter((assignment) => assignment.classId === student.currentClassId)
    .flatMap((assignment) => {
      const submission = assignment.submissions.find((item) => item.studentId === student._id);
      return [{ assignment, submission }];
    });

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" className="-ml-3">
        <Link to="/classes/$classId" params={{ classId: student.currentClassId }}>
          <ArrowLeft />
          {className}
        </Link>
      </Button>
      <PageHeader
        eyebrow={student.admissionNumber}
        title={`${student.firstName} ${student.lastName}`}
        description={`${className} · ${student.gender}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Overall average"
          value={average === null ? "—" : `${average}%`}
          hint={`${scores.length} subject records`}
          icon={BookOpen}
          tone="accent"
        />

        <StatCard
          label="Attendance"
          value={attendance.records.length ? `${attendance.rate}%` : "—"}
          hint={`${attendance.absent} absences`}
          icon={CalendarCheck}
        />

        <StatCard
          label="Tests taken"
          value={assessmentRecords.length}
          hint="Submitted assessments"
          icon={ClipboardList}
        />

        <StatCard
          label="Assignments"
          value={`${assignmentRecords.filter((record) => record.submission).length}/${assignmentRecords.length}`}
          hint="Submitted"
          icon={Users}
        />
      </div>

      <div className={`grid gap-6 ${demoStudent ? "lg:grid-cols-3" : "lg:grid-cols-1"}`}>
        <Panel title="Student & guardian details" className={demoStudent ? "" : "lg:col-span-1"}>
          <div className="flex items-center gap-4">
            <Initials
              name={`${student.firstName} ${student.lastName}`}
              className="size-16 bg-primary text-lg text-primary-foreground"
            />
            <div>
              <p className="font-semibold">
                {student.firstName} {student.lastName}
              </p>
              <p className="text-sm text-muted-foreground">{student.admissionNumber}</p>
            </div>
          </div>
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <Detail label="Age" value={String(student.age)} />
            <Detail label="Date of birth" value={displayDate(student.dateOfBirth)} />
            <Detail label="Gender" value={student.gender} />
            <Detail label="Current class" value={className} />
            <Detail label="Class teacher" value={student.currentClass?.classTeacher ?? "—"} />
            <Detail
              label="Academic year"
              value={student.currentAcademicYear ?? student.currentClass?.academicYear ?? "—"}
            />
            <Detail label="Enrolled" value={displayDate(student.enrollmentDate)} />
            <Detail label="Student status" value={student.isGraduated ? "Graduated" : "Active"} />
            <Detail label="Guardian" value={student.guardianName} />
            <Detail label="Guardian phone" value={student.guardianPhone} />
            <Detail label="Guardian email" value={student.guardianEmail ?? "—"} />
            <Detail label="Home address" value={student.address} className="sm:col-span-2" />
          </dl>
          <div className="mt-5 border-t pt-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              School account
            </p>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <Detail label="Email" value={student.account?.email ?? "—"} />
              <Detail label="Account status" value={student.account?.status ?? "—"} />
              <Detail label="Last login" value={displayDateTime(student.account?.lastLogin)} />
            </dl>
          </div>
        </Panel>

        {demoStudent && (
          <Panel title="Teacher notes" className="lg:col-span-2">
            <Label htmlFor="student-notes">Private pastoral or academic notes</Label>
            <Textarea
              id="student-notes"
              rows={6}
              maxLength={1000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add observations, support needs or follow-up notes…"
              className="mt-2"
            />
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{notes.length}/1000 characters</span>
              <Button onClick={saveNotes} disabled={saving || notes === demoStudent.notes}>
                {saving ? <Loader2 className="animate-spin" /> : <Save />}Save notes
              </Button>
            </div>
          </Panel>
        )}
      </div>

      <Panel title="Academic performance">
        {scores.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No score records"
            description="No local teaching records are available for this student yet."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead className="text-right">CA 1</TableHead>
                  <TableHead className="text-right">CA 2</TableHead>
                  <TableHead className="text-right">Exam</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Remark</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scores.map((score) => {
                  const total = scoreTotal(score);
                  const grade = gradeFor(total);
                  return (
                    <TableRow key={score.subject}>
                      <TableCell className="font-medium">{score.subject}</TableCell>
                      <TableCell className="text-right">{score.ca1}</TableCell>
                      <TableCell className="text-right">{score.ca2}</TableCell>
                      <TableCell className="text-right">{score.exam}</TableCell>
                      <TableCell className="text-right font-semibold">{total}</TableCell>
                      <TableCell>{grade.grade}</TableCell>
                      <TableCell>{grade.remark}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Test & examination records">
          {assessmentRecords.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No submitted assessments" />
          ) : (
            <ul className="space-y-3">
              {assessmentRecords.map(({ assessment, submission }) => (
                <li key={assessment.id} className="rounded-xl border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to="/assessments/$assessmentId"
                        params={{ assessmentId: assessment.id }}
                        className="font-medium hover:underline"
                      >
                        {assessment.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {assessment.subject} · {fmtDateTime(submission.submittedAt)}
                      </p>
                    </div>
                    <StatusBadge status={submission.reviewed ? "graded" : "ungraded"} />
                  </div>
                  <p className="mt-2 text-sm">
                    {studentCanSeeScore(assessment) ? (
                      <>
                        <span className="font-semibold">
                          {finalScore(submission)}/{totalMarks(assessment.questions)}
                        </span>{" "}
                        marks
                      </>
                    ) : (
                      "Score awaiting teacher release"
                    )}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Assignment records">
          <ul className="space-y-3">
            {assignmentRecords.map(({ assignment, submission }) => (
              <li key={assignment.id} className="rounded-xl border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{assignment.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {assignment.subject} · Due {fmtDate(assignment.dueAt)}
                    </p>
                  </div>
                  <StatusBadge
                    status={
                      submission ? (submission.grade === null ? "ungraded" : "graded") : "pending"
                    }
                    {...(!submission ? { label: "Not submitted" } : {})}
                  />
                </div>
                {submission && (
                  <p className="mt-2 text-sm">
                    {submission.grade === null ? (
                      "Awaiting grade"
                    ) : (
                      <>
                        <span className="font-semibold">
                          {submission.grade}/{assignment.maxScore}
                        </span>{" "}
                        · {submission.feedback}
                      </>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Recent attendance">
        {attendance.records.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No local attendance records are available for this student yet.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {attendance.records.slice(0, 12).map((record) => (
              <div
                key={record.date}
                className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
              >
                <span>{fmtDate(`${record.date}T12:00:00`)}</span>
                <StatusBadge status={record.status} />
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
