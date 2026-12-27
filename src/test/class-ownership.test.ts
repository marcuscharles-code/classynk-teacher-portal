import { describe, expect, it } from "vitest";
import { createSeed } from "@/lib/mock-data";
import { activeStudents, canViewStudentInAssignedClass, teacherView } from "@/lib/class-access";
import { saveClassAttendance, summarizeAttendance } from "@/lib/attendance";

const now = new Date("2026-12-15T10:00:00.000Z");
const seed = () => createSeed(now);

describe("Teacher's own class", () => {
  it("shows only the assigned class and its active students", () => {
    const view = teacherView(seed());
    expect(view.classes.map((c) => c._id)).toEqual(["jss2a"]);
    expect(view.students).toHaveLength(14);
    expect(view.students.every((s) => s.currentClassId === "jss2a")).toBe(true);
    expect(view.attendanceRecords.every((r) => r.classId === "jss2a")).toBe(true);
  });
  it("shows no classes or students when the teacher is unassigned", () => {
    const data = seed();
    data.teacher.currentClassId = null;
    const view = teacherView(data);
    expect(view.classes).toEqual([]);
    expect(view.students).toEqual([]);
    expect(view.attendanceRecords).toEqual([]);
  });
  it("rejects mismatched class-teacher and school references", () => {
    const data = seed();
    const c = data.classes[0]!;
    c.classTeacher.teacherId = "another-teacher";
    expect(teacherView(data).classes).toEqual([]);
    c.classTeacher.teacherId = data.teacher._id;
    c.schoolId = "another-school";
    expect(teacherView(data).classes).toEqual([]);
  });
  it("excludes moved, removed and graduated students", () => {
    const data = seed();
    const c = data.classes[0]!;
    c.students[0]!.status = "moved";
    c.students[1]!.status = "removed";
    c.students[2]!.status = "graduated";
    expect(activeStudents(c, data.students)).toHaveLength(11);
  });
});

describe("Direct student profile access", () => {
  const roster = [{ _id: "student-1", status: "active" }];

  it("allows an active roster student in an assigned active class", () => {
    expect(canViewStudentInAssignedClass("student-1", "class-1", ["class-1"], true, roster)).toBe(
      true,
    );
  });

  it("rejects students outside assigned classes or outside the active roster", () => {
    expect(canViewStudentInAssignedClass("student-1", "class-2", ["class-1"], true, roster)).toBe(
      false,
    );
    expect(canViewStudentInAssignedClass("student-2", "class-1", ["class-1"], true, roster)).toBe(
      false,
    );
    expect(canViewStudentInAssignedClass("student-1", "class-1", ["class-1"], false, roster)).toBe(
      false,
    );
  });

  it("accepts the alternate studentId roster key used by some class responses", () => {
    expect(
      canViewStudentInAssignedClass("student-1", "class-1", ["class-1"], true, [
        { studentId: "student-1", status: "active" },
      ]),
    ).toBe(true);
  });
});

describe("Backend-matching mock attendance", () => {
  it("uses present/absent, defaults unmarked students to absent and stores backend snapshots", () => {
    const data = saveClassAttendance(
      seed(),
      "jss2a",
      "2026-12-15",
      { "jss2a-s1": "present" },
      1,
      now,
    );
    const r = data.attendanceRecords.find((r) => r.date === "2026-12-15T00:00:00.000Z")!;
    expect(r.summary).toEqual({ total: 14, present: 1, absent: 13, presentPercentage: 7.14 });
    expect(r.markedBy).toBe(data.teacher.userId);
    expect(r.classDisplayName).toBe("JSS 2A");
    expect(r.academicYear).toBe("2026/2027");
    expect(r.students[0]!.admissionNumber).toBe("CLS/1040");
  });
  it("only permits the teacher's own class", () => {
    expect(() => saveClassAttendance(seed(), "jss3b", "2026-12-15", {}, 1, now)).toThrow(
      "Only the class teacher",
    );
  });
  it("rejects writes when no class is assigned", () => {
    const data = seed();
    data.teacher.currentClassId = null;
    expect(() => saveClassAttendance(data, "jss2a", "2026-12-15", {}, 1, now)).toThrow(
      "Only the class teacher",
    );
  });
  it("rejects historical and future writes", () => {
    for (const date of ["2026-12-14", "2026-12-16"])
      expect(() => saveClassAttendance(seed(), "jss2a", date, {}, 1, now)).toThrow("today");
  });
  it("rejects weekend marking", () => {
    expect(() =>
      saveClassAttendance(seed(), "jss2a", "2026-12-19", {}, 1, new Date("2026-12-19T10:00:00Z")),
    ).toThrow("Monday to Friday");
  });
  it("rejects a student from another class", () => {
    expect(() =>
      saveClassAttendance(seed(), "jss2a", "2026-12-15", { "jss3b-s1": "present" }, 1, now),
    ).toThrow("outside your active class");
  });
  it("updates today's single record without changing its original marking time", () => {
    const first = saveClassAttendance(seed(), "jss2a", "2026-12-15", {}, 1, now);
    const edited = saveClassAttendance(
      first,
      "jss2a",
      "2026-12-15",
      { "jss2a-s1": "present" },
      1,
      new Date("2026-12-15T12:00:00Z"),
    );
    const records = edited.attendanceRecords.filter((r) => r.date === "2026-12-15T00:00:00.000Z");
    expect(records).toHaveLength(1);
    expect(records[0]!.markedAt).toBe(now.toISOString());
    expect(records[0]!.lastEditedAt).toBe("2026-12-15T12:00:00.000Z");
  });
  it("saves the selected semester", () => {
    const data = saveClassAttendance(seed(), "jss2a", "2026-12-15", {}, 2, now);
    expect(data.attendanceRecords.find((r) => r.date.slice(0, 10) === "2026-12-15")!.semester).toBe(
      2,
    );
  });
  it("does not include removed students in a new register", () => {
    const data = seed();
    data.classes[0]!.students[0]!.status = "removed";
    const saved = saveClassAttendance(data, "jss2a", "2026-12-15", {}, 1, now);
    expect(
      saved.attendanceRecords.find((r) => r.date.slice(0, 10) === "2026-12-15")!.summary.total,
    ).toBe(13);
  });
  it("rounds attendance percentage to two decimal places", () => {
    expect(summarizeAttendance({ a: "present", b: "absent", c: "absent" }).rate).toBe(33.33);
  });
});
