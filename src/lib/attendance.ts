import type { AttendanceMap, AttendanceStatus, PortalData } from "./types";
import { activeStudents, ownsClass } from "./class-access";

export interface AttendanceSummary {
  marked: number;
  present: number;
  absent: number;
  rate: number;
}

export function emptyAttendanceSummary(): AttendanceSummary {
  return { marked: 0, present: 0, absent: 0, rate: 0 };
}

export function summarizeAttendance(records: Record<string, AttendanceStatus> | undefined): AttendanceSummary {
  const summary = emptyAttendanceSummary();
  if (!records) return summary;
  for (const status of Object.values(records)) {
    summary[status] += 1;
    summary.marked += 1;
  }
  summary.rate = summary.marked ? Math.round((summary.present / summary.marked) * 10000) / 100 : 0;
  return summary;
}

export function studentAttendance(attendance: AttendanceMap, classId: string, studentId: string): AttendanceSummary & { records: { date: string; status: AttendanceStatus }[] } {
  const records: { date: string; status: AttendanceStatus }[] = [];
  const prefix = `${classId}|`;
  for (const [key, register] of Object.entries(attendance)) {
    if (!key.startsWith(prefix)) continue;
    const status = register[studentId];
    if (!status) continue;
    const date = key.slice(prefix.length);
    records.push({ date, status });
  }
  records.sort((a, b) => b.date.localeCompare(a.date));
  // Rebuild a student-only register so the same summary rules apply everywhere.
  const studentRegister = Object.fromEntries(records.map((r) => [r.date, r.status]));
  return { ...summarizeAttendance(studentRegister), records };
}

export function attendanceRate(attendance: AttendanceMap, classId: string): number {
  const combined: Record<string, AttendanceStatus> = {};
  const prefix = `${classId}|`;
  for (const [key, register] of Object.entries(attendance)) {
    if (!key.startsWith(prefix)) continue;
    for (const [studentId, status] of Object.entries(register)) combined[`${key}|${studentId}`] = status;
  }
  return summarizeAttendance(combined).rate;
}

export function saveClassAttendance(data: PortalData, classId: string, date: string, statuses: Record<string, AttendanceStatus>, semester: 1 | 2, now: Date): PortalData {
  const schoolClass = data.classes.find((c) => c._id === classId);
  if (!schoolClass || !ownsClass(data.teacher, schoolClass)) throw new Error("Only the class teacher can mark attendance for this class.");
  const today = now.toISOString().slice(0, 10);
  if (date !== today) throw new Error("Attendance can only be marked or corrected today. Past registers are read-only.");
  if ([0, 6].includes(now.getUTCDay())) throw new Error("Attendance can only be marked Monday to Friday.");
  if (semester !== 1 && semester !== 2) throw new Error("Choose semester 1 or 2.");
  if (!/^\d{4}\/\d{4}$/.test(schoolClass.academicYear)) throw new Error("Invalid academic year.");
  const students = activeStudents(schoolClass, data.students);
  if (!students.length) throw new Error("There are no active students in your class.");
  const ids = new Set(students.map((s) => s._id));
  if (Object.keys(statuses).some((id) => !ids.has(id))) throw new Error("Attendance contains a student outside your active class.");
  const entries = students.map((s) => ({ studentId: s._id, firstName: s.firstName, lastName: s.lastName, admissionNumber: s.admissionNumber, status: statuses[s._id] ?? "absent" }));
  if (entries.some((s) => s.status !== "present" && s.status !== "absent")) throw new Error("Only present or absent attendance is supported.");
  const stamp = now.toISOString();
  const existing = data.attendanceRecords.find((r) => r.classId === classId && r.date.slice(0, 10) === date);
  const present = entries.filter((s) => s.status === "present").length;
  const record = { schoolId: schoolClass.schoolId, classId, classDisplayName: schoolClass.displayName, academicYear: schoolClass.academicYear,
    semester: existing?.semester ?? semester, date: `${date}T00:00:00.000Z`, markedBy: existing?.markedBy ?? data.teacher.userId,
    markedAt: existing?.markedAt ?? stamp, ...(existing ? { lastEditedAt: stamp } : {}), students: entries,
    summary: { total: entries.length, present, absent: entries.length - present, presentPercentage: Math.round(present / entries.length * 10000) / 100 },
    createdAt: existing?.createdAt ?? stamp, updatedAt: stamp };
  return { ...data, attendanceRecords: [...data.attendanceRecords.filter((r) => !(r.classId === classId && r.date.slice(0, 10) === date)), record] };
}
