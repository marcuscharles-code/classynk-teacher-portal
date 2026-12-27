import type { PortalData, SchoolClass, Student, Teacher } from "./types";

export function ownsClass(teacher: Teacher, schoolClass: SchoolClass): boolean {
  return (
    teacher.currentClassId === schoolClass._id &&
    teacher.schoolId === schoolClass.schoolId &&
    schoolClass.classTeacher.teacherId === teacher._id &&
    schoolClass.isActive
  );
}

export function activeStudents(schoolClass: SchoolClass, students: Student[]): Student[] {
  const ids = new Set(
    schoolClass.students.filter((s) => s.status === "active").map((s) => s.studentId),
  );
  return students.filter(
    (s) =>
      ids.has(s._id) &&
      s.currentClassId === schoolClass._id &&
      s.schoolId === schoolClass.schoolId &&
      !s.isGraduated,
  );
}

export interface StudentRosterEntry {
  _id?: string;
  studentId?: string;
  status?: string;
}

export function canViewStudentInAssignedClass(
  studentId: string,
  currentClassId: string,
  assignedClassIds: readonly string[],
  classIsActive: boolean,
  roster: readonly StudentRosterEntry[],
): boolean {
  return (
    classIsActive &&
    assignedClassIds.includes(currentClassId) &&
    roster.some(
      (student) =>
        (student._id === studentId || student.studentId === studentId) &&
        student.status === "active",
    )
  );
}

/** Frontend demo projection only; this is not server-side authorization. */
export function teacherView(data: PortalData): PortalData {
  const classes = data.classes.filter((c) => ownsClass(data.teacher, c));
  const classIds = new Set(classes.map((c) => c._id));
  const students = classes.flatMap((c) => activeStudents(c, data.students));
  const studentIds = new Set(students.map((s) => s._id));
  const attendanceRecords = data.attendanceRecords.filter(
    (r) => classIds.has(r.classId) && r.schoolId === data.teacher.schoolId,
  );
  return {
    ...data,
    classes,
    students,
    attendanceRecords,
    attendance: Object.fromEntries(
      attendanceRecords.map((r) => [
        `${r.classId}|${r.date.slice(0, 10)}`,
        Object.fromEntries(r.students.map((s) => [s.studentId, s.status])),
      ]),
    ),
    assignments: data.assignments.filter((a) => classIds.has(a.classId)),
    timetable: data.timetable.filter((t) => classIds.has(t.classId)),
    scores: data.scores.filter((s) => studentIds.has(s.studentId)),
    assessments: data.assessments.filter((a) => classIds.has(a.classId)),
    homework: data.homework.filter((a) => classIds.has(a.classId)),
  };
}
