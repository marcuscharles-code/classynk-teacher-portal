import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, CalendarCheck, ClipboardList, Loader2, Mail, MapPin, Phone, Save, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState, Initials, PageHeader, Panel, StatCard, StatusBadge } from "@/components/portal/ui";
import { studentAttendance } from "@/lib/attendance";
import { fmtDate, fmtDateTime } from "@/lib/dates";
import { finalScore, gradeFor, scoreTotal, studentCanSeeScore, totalMarks } from "@/lib/grading";
import { usePortal } from "@/lib/portal-store";

export const Route = createFileRoute("/students/$studentId")({
  head: () => ({
    meta: [
      { title: "Student profile · Classynk Teacher Portal" },
      { name: "description", content: "Student profile, academic performance, assessment history and attendance records." },
      { property: "og:title", content: "Student profile · Classynk Teacher Portal" },
      { property: "og:description", content: "Student profile, academic performance, assessment history and attendance records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudentProfilePage,
});

function StudentProfilePage() {
  const { studentId } = Route.useParams();
  const { data, mutate } = usePortal();
  const student = data.students.find((s) => s.id === studentId);
  const [notes, setNotes] = useState(student?.notes ?? "");
  const [saving, setSaving] = useState(false);
  useEffect(() => setNotes(student?.notes ?? ""), [student?.notes]);

  if (!student) return <EmptyState icon={User} title="Student not found" description="This student is not in one of your assigned classes." action={<Button asChild><Link to="/classes">Back to my classes</Link></Button>} />;
  const schoolClass = data.classes.find((c) => c.id === student.classId);
  const scores = data.scores.filter((s) => s.studentId === student.id);
  const average = scores.length ? Math.round(scores.reduce((sum, s) => sum + scoreTotal(s), 0) / scores.length) : 0;
  const attendance = studentAttendance(data.attendance, student.classId, student.id);
  const assessmentRecords = data.assessments.flatMap((a) => {
    const submission = a.submissions.find((s) => s.studentId === student.id);
    return submission ? [{ assessment: a, submission }] : [];
  });
  const assignmentRecords = data.homework.flatMap((h) => {
    const submission = h.submissions.find((s) => s.studentId === student.id);
    return [{ assignment: h, submission }];
  });

  async function saveNotes() {
    if (notes.length > 1000) return;
    setSaving(true);
    await mutate((d) => ({ ...d, students: d.students.map((s) => s.id === studentId ? { ...s, notes: notes.trim() } : s) }), { success: "Student notes saved" });
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" className="-ml-3"><Link to="/classes/$classId" params={{ classId: student.classId }}><ArrowLeft />{schoolClass?.name ?? "Class"}</Link></Button>
      <PageHeader eyebrow={student.admissionNo} title={`${student.firstName} ${student.lastName}`} description={`${schoolClass?.name ?? "Unknown class"} · ${student.gender}`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Overall average" value={`${average}%`} hint={`${scores.length} subject records`} icon={BookOpen} tone="accent" />
        <StatCard label="Attendance" value={`${attendance.rate}%`} hint={`${attendance.absent} absences · ${attendance.late} late`} icon={CalendarCheck} />
        <StatCard label="Tests taken" value={assessmentRecords.length} hint="Submitted assessments" icon={ClipboardList} />
        <StatCard label="Assignments" value={`${assignmentRecords.filter((r) => r.submission).length}/${assignmentRecords.length}`} hint="Submitted" icon={Users} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Student & guardian details">
          <div className="flex items-center gap-4"><Initials name={`${student.firstName} ${student.lastName}`} className="size-16 bg-primary text-lg text-primary-foreground" /><div><p className="font-semibold">{student.firstName} {student.lastName}</p><p className="text-sm text-muted-foreground">Born {fmtDate(student.dateOfBirth)}</p></div></div>
          <dl className="mt-5 space-y-3 text-sm"><div><dt className="text-muted-foreground">Guardian</dt><dd className="font-medium">{student.guardian}</dd></div><div><dt className="flex items-center gap-1.5 text-muted-foreground"><Phone className="size-3.5" />Guardian phone</dt><dd>{student.guardianPhone}</dd></div><div><dt className="flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-3.5" />Home address</dt><dd>{student.address}</dd></div></dl>
        </Panel>
        <Panel title="Teacher notes" className="lg:col-span-2">
          <Label htmlFor="student-notes">Private pastoral or academic notes</Label>
          <Textarea id="student-notes" rows={6} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add observations, support needs or follow-up notes…" className="mt-2" />
          <div className="mt-3 flex items-center justify-between"><span className="text-xs text-muted-foreground">{notes.length}/1000 characters</span><Button onClick={saveNotes} disabled={saving || notes === student.notes}>{saving ? <Loader2 className="animate-spin" /> : <Save />}Save notes</Button></div>
        </Panel>
      </div>
      <Panel title="Academic performance">
        <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Subject</TableHead><TableHead className="text-right">CA 1</TableHead><TableHead className="text-right">CA 2</TableHead><TableHead className="text-right">Exam</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Grade</TableHead><TableHead>Remark</TableHead></TableRow></TableHeader><TableBody>{scores.map((score) => { const total = scoreTotal(score); const grade = gradeFor(total); return <TableRow key={score.subject}><TableCell className="font-medium">{score.subject}</TableCell><TableCell className="text-right">{score.ca1}</TableCell><TableCell className="text-right">{score.ca2}</TableCell><TableCell className="text-right">{score.exam}</TableCell><TableCell className="text-right font-semibold">{total}</TableCell><TableCell>{grade.grade}</TableCell><TableCell>{grade.remark}</TableCell></TableRow>; })}</TableBody></Table></div>
      </Panel>
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Test & examination records">
          {assessmentRecords.length === 0 ? <EmptyState icon={ClipboardList} title="No submitted assessments" /> : <ul className="space-y-3">{assessmentRecords.map(({ assessment, submission }) => <li key={assessment.id} className="rounded-xl border p-4"><div className="flex items-start justify-between gap-3"><div><Link to="/assessments/$assessmentId" params={{ assessmentId: assessment.id }} className="font-medium hover:underline">{assessment.title}</Link><p className="text-xs text-muted-foreground">{assessment.subject} · {fmtDateTime(submission.submittedAt)}</p></div><StatusBadge status={submission.reviewed ? "graded" : "ungraded"} /></div><p className="mt-2 text-sm">{studentCanSeeScore(assessment) ? <><span className="font-semibold">{finalScore(submission)}/{totalMarks(assessment.questions)}</span> marks</> : "Score awaiting teacher release"}</p></li>)}</ul>}
        </Panel>
        <Panel title="Assignment records">
          <ul className="space-y-3">{assignmentRecords.map(({ assignment, submission }) => <li key={assignment.id} className="rounded-xl border p-4"><div className="flex items-start justify-between gap-3"><div><Link to="/assignments/$assignmentId" params={{ assignmentId: assignment.id }} className="font-medium hover:underline">{assignment.title}</Link><p className="text-xs text-muted-foreground">{assignment.subject} · Due {fmtDate(assignment.dueAt)}</p></div><StatusBadge status={submission ? submission.grade === null ? "ungraded" : "graded" : "pending"} label={submission ? undefined : "Not submitted"} /></div>{submission && <p className="mt-2 text-sm">{submission.grade === null ? "Awaiting grade" : <><span className="font-semibold">{submission.grade}/{assignment.maxScore}</span> · {submission.feedback}</>}</p>}</li>)}</ul>
        </Panel>
      </div>
      <Panel title="Recent attendance">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{attendance.records.slice(0, 12).map((record) => <div key={record.date} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"><span>{fmtDate(`${record.date}T12:00:00`)}</span><StatusBadge status={record.status} /></div>)}</div>
      </Panel>
    </div>
  );
}
