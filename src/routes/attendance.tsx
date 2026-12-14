import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CalendarCheck, CalendarDays, Check, CheckCircle2, Loader2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, FieldError, Initials, PageHeader, Panel, StatCard, StatusBadge } from "@/components/portal/ui";
import { attendanceKey, fmtDate, isSchoolDay, toISODate } from "@/lib/dates";
import { summarizeAttendance, studentAttendance } from "@/lib/attendance";
import { useLookups, usePortal } from "@/lib/portal-store";
import type { AttendanceStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/attendance")({
  head: () => ({
    meta: [
      { title: "Class attendance · Classynk Teacher Portal" },
      { name: "description", content: "Mark daily class attendance, review history and monthly attendance summaries." },
      { property: "og:title", content: "Class attendance · Classynk Teacher Portal" },
      { property: "og:description", content: "Mark daily class attendance, review history and monthly attendance summaries." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AttendancePage,
});

const STATUSES: { value: AttendanceStatus; label: string }[] = [
  { value: "present", label: "Present" },
  { value: "late", label: "Late" },
  { value: "absent", label: "Absent" },
  { value: "excused", label: "Excused" },
];

function AttendancePage() {
  const { data, mutate } = usePortal();
  const { studentsIn } = useLookups();
  const [classId, setClassId] = useState(data.classes[0]?.id ?? "");
  const [date, setDate] = useState(() => toISODate(new Date()));
  const [month, setMonth] = useState(() => toISODate(new Date()).slice(0, 7));
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const students = studentsIn(classId);
  const saved = data.attendance[attendanceKey(classId, date)];

  useEffect(() => {
    setDraft(saved ? { ...saved } : {});
    setError("");
  }, [classId, date, saved]);

  const summary = summarizeAttendance(draft);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved ?? {});
  const history = useMemo(() => Object.keys(data.attendance)
    .filter((key) => key.startsWith(`${classId}|`))
    .map((key) => ({ date: key.slice(classId.length + 1), summary: summarizeAttendance(data.attendance[key]) }))
    .sort((a, b) => b.date.localeCompare(a.date)), [data.attendance, classId]);

  const monthlyHistory = history.filter((h) => h.date.startsWith(month));
  const monthlyTotals = useMemo(() => {
    const combined: Record<string, AttendanceStatus> = {};
    for (const row of monthlyHistory) {
      const register = data.attendance[attendanceKey(classId, row.date)];
      for (const [studentId, status] of Object.entries(register ?? {})) combined[`${row.date}|${studentId}`] = status;
    }
    return summarizeAttendance(combined);
  }, [data.attendance, classId, monthlyHistory]);

  function setStatus(studentId: string, status: AttendanceStatus) {
    setDraft((current) => ({ ...current, [studentId]: status }));
    setError("");
  }

  async function saveRegister() {
    if (date > toISODate(new Date())) { setError("Attendance cannot be marked for a future date."); return; }
    if (!isSchoolDay(new Date(`${date}T12:00:00`))) { setError("Choose a school day (Monday to Friday)."); return; }
    if (students.some((s) => !draft[s.id])) { setError("Mark every student before saving the register."); return; }
    setSaving(true); setError("");
    await mutate((d) => {
      const key = attendanceKey(classId, date);
      return { ...d, attendance: { ...d.attendance, [key]: { ...draft } } };
    }, { success: `Attendance saved for ${fmtDate(`${date}T12:00:00`)}` });
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Teaching" title="Class attendance" description="Mark the daily register and spot attendance patterns across your classes." />
      <Panel>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_220px_220px_auto] lg:items-end">
          <div>
            <Label>Class</Label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="mt-1.5"><SelectValue placeholder="Choose a class" /></SelectTrigger>
              <SelectContent>{data.classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}{c.isFormClass ? " · Form class" : ""}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label htmlFor="attendance-date">Register date</Label><Input id="attendance-date" type="date" max={toISODate(new Date())} value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5" /></div>
          <div><Label htmlFor="attendance-month">Summary month</Label><Input id="attendance-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="mt-1.5" /></div>
          <Button variant="outline" onClick={() => { setDraft(Object.fromEntries(students.map((s) => [s.id, "present" as const]))); setError(""); }}><CheckCircle2 />Mark all present</Button>
        </div>
      </Panel>

      <Tabs defaultValue="daily">
        <TabsList className="grid w-full grid-cols-3 sm:w-auto"><TabsTrigger value="daily">Daily register</TabsTrigger><TabsTrigger value="history">History</TabsTrigger><TabsTrigger value="monthly">Monthly summary</TabsTrigger></TabsList>
        <TabsContent value="daily" className="space-y-5 pt-3">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Students" value={students.length} hint={`${summary.marked} marked`} icon={Users} />
            <StatCard label="Present" value={summary.present} hint={`${summary.late} late arrivals`} icon={Check} />
            <StatCard label="Absent" value={summary.absent} hint={`${summary.excused} excused`} icon={CalendarDays} />
            <StatCard label="Attendance rate" value={`${summary.rate}%`} hint="Present and late" icon={CalendarCheck} tone="accent" />
          </div>
          <Panel title={`${data.classes.find((c) => c.id === classId)?.name ?? "Class"} register`} action={saved && <StatusBadge status="graded" label="Previously saved" />}>
            {students.length === 0 ? <EmptyState icon={Users} title="No students in this class" /> : (
              <div className="space-y-3">
                {students.map((student) => (
                  <div key={student.id} className="grid gap-3 rounded-xl border p-3 lg:grid-cols-[minmax(220px,1fr)_auto] lg:items-center">
                    <div className="flex min-w-0 items-center gap-3"><Initials name={`${student.firstName} ${student.lastName}`} /><div className="min-w-0"><p className="truncate font-medium">{student.firstName} {student.lastName}</p><p className="text-xs text-muted-foreground">{student.admissionNo}</p></div></div>
                    <div className="grid grid-cols-4 gap-1 rounded-lg bg-muted p-1" role="group" aria-label={`Attendance for ${student.firstName} ${student.lastName}`}>
                      {STATUSES.map((status) => <button key={status.value} type="button" onClick={() => setStatus(student.id, status.value)} aria-pressed={draft[student.id] === status.value} className={cn("rounded-md px-2 py-2 text-xs font-medium transition-colors sm:px-3", draft[student.id] === status.value ? status.value === "absent" ? "bg-destructive text-destructive-foreground" : status.value === "late" ? "bg-highlight text-highlight-foreground" : "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-background")}>{status.label}</button>)}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div><FieldError message={error} />{!error && <p className="text-xs text-muted-foreground">{saved ? "Saving will update this day's register." : "Every student needs a status before you can save."}</p>}</div>
              <Button onClick={saveRegister} disabled={saving || !dirty || students.length === 0}>{saving && <Loader2 className="animate-spin" />}{saved ? "Update register" : "Save register"}</Button>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="history" className="pt-3">
          <Panel title="Daily attendance history">
            {history.length === 0 ? <EmptyState icon={CalendarDays} title="No attendance recorded yet" description="Saved daily registers will appear here." /> : <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead className="text-right">Present</TableHead><TableHead className="text-right">Late</TableHead><TableHead className="text-right">Absent</TableHead><TableHead className="text-right">Excused</TableHead><TableHead className="text-right">Rate</TableHead><TableHead /></TableRow></TableHeader><TableBody>{history.map((row) => <TableRow key={row.date}><TableCell className="font-medium">{fmtDate(`${row.date}T12:00:00`)}</TableCell><TableCell className="text-right">{row.summary.present}</TableCell><TableCell className="text-right">{row.summary.late}</TableCell><TableCell className="text-right">{row.summary.absent}</TableCell><TableCell className="text-right">{row.summary.excused}</TableCell><TableCell className="text-right font-semibold">{row.summary.rate}%</TableCell><TableCell><Button size="sm" variant="ghost" onClick={() => { setDate(row.date); }}>Open</Button></TableCell></TableRow>)}</TableBody></Table></div>}
          </Panel>
        </TabsContent>

        <TabsContent value="monthly" className="space-y-5 pt-3">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="School days saved" value={monthlyHistory.length} hint={month} icon={CalendarDays} />
            <StatCard label="Average attendance" value={`${monthlyTotals.rate}%`} hint={`${monthlyTotals.marked} records`} icon={CalendarCheck} tone="accent" />
            <StatCard label="Absences" value={monthlyTotals.absent} hint={`${monthlyTotals.excused} excused`} icon={Users} />
            <StatCard label="Late arrivals" value={monthlyTotals.late} hint="Across the month" icon={CalendarCheck} />
          </div>
          <Panel title="Student monthly summary">
            <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Student</TableHead><TableHead className="text-right">Present</TableHead><TableHead className="text-right">Late</TableHead><TableHead className="text-right">Absent</TableHead><TableHead className="text-right">Excused</TableHead><TableHead className="text-right">Attendance</TableHead></TableRow></TableHeader><TableBody>{students.map((student) => { const record = studentAttendance(data.attendance, classId, student.id); const monthly = record.records.filter((r) => r.date.startsWith(month)); const sum = summarizeAttendance(Object.fromEntries(monthly.map((r) => [r.date, r.status]))); return <TableRow key={student.id}><TableCell><p className="font-medium">{student.firstName} {student.lastName}</p><p className="text-xs text-muted-foreground">{student.admissionNo}</p></TableCell><TableCell className="text-right">{sum.present}</TableCell><TableCell className="text-right">{sum.late}</TableCell><TableCell className="text-right">{sum.absent}</TableCell><TableCell className="text-right">{sum.excused}</TableCell><TableCell className="text-right font-semibold">{sum.marked ? `${sum.rate}%` : "—"}</TableCell></TableRow>; })}</TableBody></Table></div>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
