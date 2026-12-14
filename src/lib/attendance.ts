import type { AttendanceMap, AttendanceStatus } from "./types";

export interface AttendanceSummary {
  marked: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
}

export function emptyAttendanceSummary(): AttendanceSummary {
  return { marked: 0, present: 0, absent: 0, late: 0, excused: 0, rate: 0 };
}

export function summarizeAttendance(records: Record<string, AttendanceStatus> | undefined): AttendanceSummary {
  const summary = emptyAttendanceSummary();
  if (!records) return summary;
  for (const status of Object.values(records)) {
    summary[status] += 1;
    summary.marked += 1;
  }
  summary.rate = summary.marked ? Math.round(((summary.present + summary.late) / summary.marked) * 100) : 0;
  return summary;
}

export function studentAttendance(attendance: AttendanceMap, classId: string, studentId: string): AttendanceSummary & { records: { date: string; status: AttendanceStatus }[] } {
  const records: { date: string; status: AttendanceStatus }[] = [];
  const byStatus: Record<string, AttendanceStatus> = {};
  const prefix = `${classId}|`;
  for (const [key, register] of Object.entries(attendance)) {
    if (!key.startsWith(prefix)) continue;
    const status = register[studentId];
    if (!status) continue;
    const date = key.slice(prefix.length);
    records.push({ date, status });
    byStatus[`${classId}|${date}`] = status;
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
