import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Users,
} from "lucide-react";

import { getMyclass, getClassById } from "../../api/class.api";
import {
  editAttendance,
  getAttendanceRecord,
  getClassAttendance,
  markAttendance,
  type AttendanceRecord,
} from "../..//api/attendance.api";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

import {
  EmptyState,
  FieldError,
  Initials,
  PageHeader,
  Panel,
  StatCard,
} from "@/components/portal/ui";

import { fmtDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { AttendanceStatus } from "@/lib/types";

export const Route = createFileRoute("/attendance")({
  component: AttendancePage,
});

interface ClassStudent {
  studentId: string;
  firstName: string;
  lastName: string;
  admissionNumber: string;
  status?: string;
}

interface TeacherClass {
  _id: string;
  name: string;
  arm: string;
  displayName: string;
  academicYear: string;
  students?: ClassStudent[];
}

type PageView = "daily" | "history" | "record";

const STATUSES: {
  value: AttendanceStatus;
  label: string;
}[] = [
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
];

function getErrorMessage(error: unknown) {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return err?.response?.data?.message || err?.message || "Something went wrong. Please try again.";
}

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function formatRecordDate(date: string) {
  return fmtDate(`${date.slice(0, 10)}T12:00:00`);
}

function summarize(draft: Record<string, AttendanceStatus>) {
  const values = Object.values(draft);
  const total = values.length;
  const present = values.filter((value) => value === "present").length;
  const absent = total - present;

  return {
    total,
    present,
    absent,
    rate: total > 0 ? Math.round((present / total) * 100) : 0,
  };
}

function AttendancePage() {
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [classId, setClassId] = useState("");
  const [students, setStudents] = useState<ClassStudent[]>([]);

  const [date, setDate] = useState(getToday());
  const [semester, setSemester] = useState<1 | 2>(1);

  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});

  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);

  const [view, setView] = useState<PageView>("daily");

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingClass, setLoadingClass] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingRecord, setLoadingRecord] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  const today = getToday();

  const selectedClass = classes.find((item) => item._id === classId);

  const editable = date === today && ![0, 6].includes(new Date().getUTCDay());

  const summary = useMemo(() => summarize(draft), [draft]);

  const dirty = useMemo(() => {
    if (!selectedRecord) {
      return Object.values(draft).some((status) => status === "present");
    }

    const savedStatuses: Record<string, AttendanceStatus> = {};

    selectedRecord.students?.forEach((student) => {
      savedStatuses[String(student.studentId)] = student.status;
    });

    return students.some(
      (student) => draft[student.studentId] !== (savedStatuses[student.studentId] ?? "absent"),
    );
  }, [draft, selectedRecord, students]);

  // --------------------------------------------------
  // Load teacher's classes
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    async function loadClasses() {
      try {
        setLoadingClasses(true);
        setError("");

        const response = await getMyclass();

        if (!active) return;

        const classList = Array.isArray(response)
          ? response
          : (response?.classes ?? response?.data ?? []);

        setClasses(classList);

        if (classList.length > 0) {
          setClassId(classList[0]._id);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoadingClasses(false);
      }
    }

    loadClasses();

    return () => {
      active = false;
    };
  }, []);

  // --------------------------------------------------
  // Load selected class and attendance history
  // --------------------------------------------------

  useEffect(() => {
    if (!classId) {
      setStudents([]);
      setHistory([]);
      setSelectedRecord(null);
      setDraft({});
      return;
    }

    let active = true;

    async function loadClassData() {
      try {
        setLoadingClass(true);
        setLoadingHistory(true);
        setError("");

        setStudents([]);
        setHistory([]);
        setSelectedRecord(null);
        setDraft({});

        const [classResponse, historyResponse] = await Promise.all([
          getClassById(classId),
          getClassAttendance(classId, {
            page: 1,
            limit: 100,
          }),
        ]);

        if (!active) return;

        const classData = classResponse?.class ?? classResponse;

        const classStudents: ClassStudent[] = (classData?.students ?? [])
          .filter((student: ClassStudent) => !student.status || student.status === "active")
          .map((student: ClassStudent) => ({
            ...student,
            studentId: String(student.studentId),
          }));

        setStudents(classStudents);
        setHistory(historyResponse?.records ?? []);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) {
          setLoadingClass(false);
          setLoadingHistory(false);
        }
      }
    }

    loadClassData();

    return () => {
      active = false;
    };
  }, [classId]);

  // --------------------------------------------------
  // Load register when the date changes
  // --------------------------------------------------

  useEffect(() => {
    if (!classId || students.length === 0) {
      setSelectedRecord(null);
      setDraft({});
      return;
    }

    let active = true;

    async function loadSelectedRegister() {
      try {
        setLoadingRecord(true);
        setError("");

        const matchingRecord = history.find((record) => record.date.slice(0, 10) === date);

        if (!matchingRecord) {
          if (!active) return;

          setSelectedRecord(null);
          setDraft(
            Object.fromEntries(students.map((student) => [student.studentId, "absent"])) as Record<
              string,
              AttendanceStatus
            >,
          );

          setSemester(1);
          return;
        }

        const response = await getAttendanceRecord(matchingRecord._id);

        if (!active) return;

        setSelectedRecord(response);

        const statuses: Record<string, AttendanceStatus> = {};

        response.students?.forEach((student) => {
          statuses[String(student.studentId)] = student.status;
        });

        setDraft(
          Object.fromEntries(
            students.map((student) => [student.studentId, statuses[student.studentId] ?? "absent"]),
          ) as Record<string, AttendanceStatus>,
        );

        setSemester(response.semester === 2 ? 2 : 1);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoadingRecord(false);
      }
    }

    loadSelectedRegister();

    return () => {
      active = false;
    };
  }, [classId, date, history, students]);

  // --------------------------------------------------
  // Change attendance status
  // --------------------------------------------------

  function setStatus(studentId: string, status: AttendanceStatus) {
    setDraft((current) => ({
      ...current,
      [studentId]: status,
    }));

    setError("");
  }

  function markAllPresent() {
    setDraft(
      Object.fromEntries(students.map((student) => [student.studentId, "present"])) as Record<
        string,
        AttendanceStatus
      >,
    );

    setError("");
  }

  // --------------------------------------------------
  // Open historical record
  // --------------------------------------------------

  async function openAttendanceRecord(record: AttendanceRecord) {
    try {
      setLoadingRecord(true);
      setError("");

      const response = await getAttendanceRecord(record._id);

      const statuses: Record<string, AttendanceStatus> = {};

      response.students?.forEach((student) => {
        statuses[String(student.studentId)] = student.status;
      });

      setSelectedRecord(response);
      setDate(record.date.slice(0, 10));
      setSemester(response.semester === 2 ? 2 : 1);

      setDraft(
        Object.fromEntries(
          students.map((student) => [student.studentId, statuses[student.studentId] ?? "absent"]),
        ) as Record<string, AttendanceStatus>,
      );

      // Important: show the dedicated record view.
      setView("record");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingRecord(false);
    }
  }

  // --------------------------------------------------
  // Save or update today's attendance
  // --------------------------------------------------

  async function saveRegister() {
    if (!editable) {
      setError("Only today's weekday attendance can be marked or updated.");
      return;
    }

    if (!selectedClass) {
      setError("Please select a class.");
      return;
    }

    if (students.length === 0) {
      setError("There are no students in this class.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const presentStudentIds = students
        .filter((student) => draft[student.studentId] === "present")
        .map((student) => student.studentId);

      const result = selectedRecord
        ? await editAttendance(selectedRecord._id, {
            presentStudentIds,
          })
        : await markAttendance({
            classId,
            academicYear: selectedClass.academicYear,
            semester,
            presentStudentIds,
          });

      setSelectedRecord(result);

      const statuses: Record<string, AttendanceStatus> = {};

      result.students?.forEach((student) => {
        statuses[String(student.studentId)] = student.status;
      });

      setDraft(
        Object.fromEntries(
          students.map((student) => [student.studentId, statuses[student.studentId] ?? "absent"]),
        ) as Record<string, AttendanceStatus>,
      );

      const refreshedHistory = await getClassAttendance(classId, {
        page: 1,
        limit: 100,
      });

      setHistory(refreshedHistory.records ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // --------------------------------------------------
  // Return to history
  // --------------------------------------------------

  function backToHistory() {
    setView("history");
    setError("");
  }

  // --------------------------------------------------
  // Historical record view
  // --------------------------------------------------

  if (view === "record" && selectedRecord) {
    const recordSummary = selectedRecord.summary;

    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Attendance history"
          title={`Attendance record for ${formatRecordDate(selectedRecord.date)}`}
          description={`${selectedRecord.classDisplayName} · ${selectedRecord.academicYear} · ${
            selectedRecord.semester === 1 ? "First semester" : "Second semester"
          }`}
          actions={
            <Button variant="outline" onClick={backToHistory}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to history
            </Button>
          }
        />

        <div className="rounded-xl border border bg-muted p-4 dark:border-blue-900">
          <div className="flex items-start gap-3">
            <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground " />

            <div>
              <p className="font-semibold text-muted-foreground">
                You are viewing a past attendance record
              </p>

              <p className="mt-1 text-sm text-muted-foreground ">
                This register was previously saved. You are only reviewing the attendance for this
                date. You are not marking today's attendance.
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total students" value={recordSummary.total} icon={Users} />

          <StatCard label="Present" value={recordSummary.present} icon={CheckCircle2} />

          <StatCard label="Absent" value={recordSummary.absent} icon={CalendarDays} />

          <StatCard
            label="Attendance rate"
            value={`${recordSummary.presentPercentage}%`}
            icon={CalendarCheck}
            tone="accent"
          />
        </div>

        <Panel
          title={`Student attendance · ${formatRecordDate(selectedRecord.date)}`}
          action={
            <span className="rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
              Read only
            </span>
          }
        >
          {selectedRecord.students?.length ? (
            <div className="space-y-3">
              {selectedRecord.students.map((student) => (
                <div
                  key={student.studentId}
                  className="flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Initials name={`${student.firstName} ${student.lastName}`} />

                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {student.firstName} {student.lastName}
                      </p>

                      <p className="text-xs text-muted-foreground">{student.admissionNumber}</p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "inline-flex w-fit items-center rounded-full px-3 py-1.5 text-xs font-semibold",
                      student.status === "present"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
                    )}
                  >
                    {student.status === "present" ? "Present" : "Absent"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Users}
              title="No student details available"
              description="This attendance record does not contain student-level details."
            />
          )}
        </Panel>

        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            <ClipboardList className="mr-2 inline h-4 w-4" />
            Historical attendance records cannot be edited here.
          </p>

          <Button variant="outline" onClick={backToHistory}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to attendance history
          </Button>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // Main attendance page
  // --------------------------------------------------

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Teaching"
        title="Class attendance"
        description="Mark today's attendance or review previously saved class registers."
      />

      {error && <FieldError message={error} />}

      {loadingClasses && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading your classes...
        </div>
      )}

      {!loadingClasses && classes.length === 0 && (
        <EmptyState
          icon={Users}
          title="No class assigned"
          description="Your school admin must assign you a class before you can manage attendance."
        />
      )}

      {classes.length > 0 && (
        <>
          <Panel>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
              <div>
                <Label>Class</Label>

                <Select value={classId} onValueChange={setClassId}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="Choose a class" />
                  </SelectTrigger>

                  <SelectContent>
                    {classes.map((item) => (
                      <SelectItem key={item._id} value={item._id}>
                        {item.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {view === "daily" && (
                <>
                  <div>
                    <Label htmlFor="attendance-date">Attendance date</Label>

                    <Input
                      id="attendance-date"
                      type="date"
                      value={date}
                      max={today}
                      onChange={(event) => {
                        setDate(event.target.value);
                        setError("");
                      }}
                      className="mt-1.5"
                    />
                  </div>

                  <div>
                    <Label>Semester</Label>

                    <Select
                      value={String(semester)}
                      onValueChange={(value) => setSemester(value === "2" ? 2 : 1)}
                      disabled={Boolean(selectedRecord)}
                    >
                      <SelectTrigger className="mt-1.5">
                        <SelectValue />
                      </SelectTrigger>

                      <SelectContent>
                        <SelectItem value="1">First semester</SelectItem>
                        <SelectItem value="2">Second semester</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>
          </Panel>

          <div className="flex flex-wrap gap-2 border-b pb-3">
            <Button
              variant={view === "daily" ? "default" : "outline"}
              onClick={() => setView("daily")}
            >
              <CalendarCheck className="mr-2 h-4 w-4" />
              Daily register
            </Button>

            <Button
              variant={view === "history" ? "default" : "outline"}
              onClick={() => setView("history")}
            >
              <CalendarDays className="mr-2 h-4 w-4" />
              Attendance history
            </Button>
          </div>

          {view === "daily" && (
            <div className="space-y-5">
              <div
                className={cn(
                  "rounded-xl border p-4",
                  selectedRecord
                    ? "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
                    : "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30",
                )}
              >
                <div className="flex items-start gap-3">
                  <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0" />

                  <div>
                    <p className="font-semibold">
                      {selectedRecord
                        ? `Attendance record for ${formatRecordDate(selectedRecord.date)}`
                        : "Today's attendance register"}
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {selectedRecord
                        ? "This date already has a saved register. Use Attendance history to open the full read-only record."
                        : editable
                          ? "Select each student's attendance status and save the register when finished."
                          : "Attendance can only be marked on today's weekday. You can still review past records from History."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Students"
                  value={students.length}
                  hint="Active students"
                  icon={Users}
                />

                <StatCard label="Present" value={summary.present} icon={CheckCircle2} />

                <StatCard label="Absent" value={summary.absent} icon={CalendarDays} />

                <StatCard
                  label="Attendance rate"
                  value={`${summary.rate}%`}
                  icon={CalendarCheck}
                  tone="accent"
                />
              </div>

              <Panel
                title={`Today's register · ${selectedClass?.displayName ?? "Class"}`}
                action={
                  editable && !selectedRecord ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={markAllPresent}
                      disabled={loadingClass || loadingRecord}
                    >
                      Mark all present
                    </Button>
                  ) : undefined
                }
              >
                {loadingClass || loadingRecord ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Loading register...
                  </div>
                ) : students.length === 0 ? (
                  <EmptyState icon={Users} title="No students in this class" />
                ) : (
                  <div className="space-y-3">
                    {students.map((student) => (
                      <div
                        key={student.studentId}
                        className="grid gap-3 rounded-xl border p-3 lg:grid-cols-[minmax(220px,1fr)_auto] lg:items-center"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Initials name={`${student.firstName} ${student.lastName}`} />

                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {student.firstName} {student.lastName}
                            </p>

                            <p className="text-xs text-muted-foreground">
                              {student.admissionNumber}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                          {STATUSES.map((status) => (
                            <button
                              key={status.value}
                              type="button"
                              disabled={!editable || Boolean(selectedRecord)}
                              onClick={() => setStatus(student.studentId, status.value)}
                              className={cn(
                                "rounded-md px-3 py-2 text-xs font-medium transition-colors",
                                draft[student.studentId] === status.value
                                  ? status.value === "present"
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-destructive text-destructive-foreground"
                                  : "text-muted-foreground hover:bg-background",
                              )}
                            >
                              {status.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    {selectedRecord
                      ? "This date already has a saved attendance record. Open it from History to review the complete record."
                      : !editable
                        ? "Past dates and weekends cannot be marked or edited."
                        : "Students not marked present will be recorded as absent."}
                  </p>

                  {!selectedRecord && (
                    <Button
                      onClick={saveRegister}
                      disabled={
                        saving ||
                        loadingClass ||
                        loadingRecord ||
                        !editable ||
                        students.length === 0 ||
                        (Boolean(selectedRecord) && !dirty)
                      }
                    >
                      {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save attendance
                    </Button>
                  )}
                </div>
              </Panel>
            </div>
          )}

          {view === "history" && (
            <Panel
              title="Attendance history"
              action={
                <span className="text-xs text-muted-foreground">{history.length} records</span>
              }
            >
              {loadingHistory ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading attendance history...
                </div>
              ) : history.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="No attendance records yet"
                  description="Previously saved daily registers will appear here."
                />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Semester</TableHead>
                        <TableHead className="text-right">Present</TableHead>
                        <TableHead className="text-right">Absent</TableHead>
                        <TableHead className="text-right">Rate</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {history.map((record) => (
                        <TableRow key={record._id}>
                          <TableCell className="font-medium">
                            {formatRecordDate(record.date)}
                          </TableCell>

                          <TableCell>{record.semester === 1 ? "First" : "Second"}</TableCell>

                          <TableCell className="text-right">{record.summary.present}</TableCell>

                          <TableCell className="text-right">{record.summary.absent}</TableCell>

                          <TableCell className="text-right font-semibold">
                            {record.summary.presentPercentage}%
                          </TableCell>

                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={loadingRecord}
                              onClick={() => openAttendanceRecord(record)}
                            >
                              {loadingRecord ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                "View record"
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </Panel>
          )}
        </>
      )}
    </div>
  );
}
