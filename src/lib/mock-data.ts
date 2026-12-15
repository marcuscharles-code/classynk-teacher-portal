import { addDays, attendanceKey, isSchoolDay, toISODate } from "./dates";
import { autoScore } from "./grading";
import type { Assessment, AttendanceMap, AttendanceStatus, PortalData, Question, ScoreRecord, Student } from "./types";

function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

const FIRST_M = ["Chidi", "Tunde", "Emeka", "Ibrahim", "Segun", "Obinna", "Musa", "Kelechi", "Femi", "Daniel", "Yusuf", "Tobi"];
const FIRST_F = ["Amaka", "Zainab", "Funke", "Ngozi", "Aisha", "Temi", "Chioma", "Halima", "Ada", "Bisi", "Grace", "Kemi"];
const LAST = ["Okafor", "Adeyemi", "Bello", "Eze", "Okonkwo", "Balogun", "Abubakar", "Nwosu", "Adebayo", "Ibekwe", "Lawal", "Ogunleye", "Danjuma", "Uche"];

const CLASS_DETAILS = [
  { id: "jss2a", name: "JSS 2A", level: "Junior Secondary 2", room: "Block B, Room 4" },
  { id: "jss3b", name: "JSS 3B", level: "Junior Secondary 3", room: "Block B, Room 9" },
  { id: "ss1c", name: "SS 1C", level: "Senior Secondary 1", room: "Science Wing, Lab 2" },
];

export function createSeed(now: Date): PortalData {
  const stamp = now.toISOString();
  const academicYear = "2026/2027";
  const CLASSES = CLASS_DETAILS.map((c) => ({
    _id: c.id, schoolId: "school1", name: c.name.slice(0, -1), arm: c.name.slice(-1), displayName: c.name,
    group: "secondary" as const, academicYear, level: c.level, room: c.room,
    classTeacher: c.id === "jss2a" ? { teacherId: "t1", firstName: "Adaeze", lastName: "Nwankwo", employeeId: "TCH-2017-0217" } : { teacherId: `teacher-${c.id}` },
    students: [] as import("./types").ClassStudent[], capacity: 40, isActive: true, createdAt: stamp, updatedAt: stamp,
  }));
  const r = rng(42);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(r() * arr.length)] as T;

  const students: Student[] = [];
  let adm = 1040;
  for (const c of CLASSES) {
    for (let i = 0; i < 14; i++) {
      const female = i % 2 === 0;
      const first = female ? pick(FIRST_F) : pick(FIRST_M);
      const last = pick(LAST);
      const year = c._id.startsWith("ss") ? 2010 : c._id === "jss3b" ? 2011 : 2012;
      students.push({
        _id: `${c._id}-s${i + 1}`, userId: `user-${c._id}-${i + 1}`, schoolId: "school1", firstName: first, lastName: last, admissionNumber: `CLS/${adm++}`,
        currentClassId: c._id, gender: female ? "female" : "male", age: now.getFullYear() - year,
        dateOfBirth: `${year}-${String(1 + Math.floor(r() * 12)).padStart(2, "0")}-${String(1 + Math.floor(r() * 27)).padStart(2, "0")}`,
        guardianName: `${pick(["Mr.", "Mrs.", "Dr."])} ${last}`, guardianPhone: `+234 80${Math.floor(10000000 + r() * 89999999)}`,
        address: `${Math.floor(r() * 90) + 1} ${pick(["Allen Avenue", "Admiralty Way", "Bode Thomas St", "Awolowo Rd", "Herbert Macaulay Way"])}, Lagos`,
        notes: "", enrollmentDate: "2026-09-07T00:00:00.000Z", currentAcademicYear: academicYear, isGraduated: false, createdAt: stamp, updatedAt: stamp,
      });
    }
  }

  for (const c of CLASSES) c.students = students.filter((s) => s.currentClassId === c._id).map((s) => ({
    studentId: s._id, admissionNumber: s.admissionNumber, firstName: s.firstName, lastName: s.lastName,
    gender: s.gender, status: "active", joinedAt: s.enrollmentDate,
  }));

  const assignments = [
    { classId: "jss2a", subject: "Mathematics" }, { classId: "jss2a", subject: "Basic Technology" },
    { classId: "jss3b", subject: "Mathematics" }, { classId: "ss1c", subject: "Further Mathematics" },
    { classId: "ss1c", subject: "Mathematics" },
  ];

  const timetable = [
    [1, "08:00", "08:40", "jss2a", "Mathematics"], [1, "10:00", "10:40", "ss1c", "Further Mathematics"], [1, "12:20", "13:00", "jss3b", "Mathematics"],
    [2, "08:40", "09:20", "jss3b", "Mathematics"], [2, "11:00", "11:40", "jss2a", "Basic Technology"], [2, "13:00", "13:40", "ss1c", "Mathematics"],
    [3, "08:00", "08:40", "jss2a", "Mathematics"], [3, "09:20", "10:40", "ss1c", "Further Mathematics"],
    [4, "08:40", "09:20", "ss1c", "Mathematics"], [4, "10:00", "10:40", "jss3b", "Mathematics"], [4, "12:20", "13:00", "jss2a", "Basic Technology"],
    [5, "08:00", "08:40", "jss2a", "Mathematics"], [5, "09:20", "10:00", "jss3b", "Mathematics"], [5, "11:00", "11:40", "ss1c", "Mathematics"],
  ].map(([day, start, end, classId, subject], i) => ({
    id: `tt${i}`, day: day as number, start: start as string, end: end as string, classId: classId as string, subject: subject as string,
    room: CLASSES.find((c) => c._id === classId)?.room ?? "",
  }));

  const scores: ScoreRecord[] = [];
  for (const a of assignments) {
    for (const s of students.filter((x) => x.currentClassId === a.classId)) {
      const ability = 0.45 + r() * 0.5;
      scores.push({
        studentId: s._id, subject: a.subject,
        ca1: Math.round(20 * Math.min(1, ability + (r() - 0.5) * 0.2)),
        ca2: Math.round(20 * Math.min(1, ability + (r() - 0.5) * 0.2)),
        exam: Math.round(60 * Math.min(1, ability + (r() - 0.5) * 0.2)),
      });
    }
  }

  const attendance: AttendanceMap = {};
  const today = toISODate(now);
  for (let d = 1; d <= 45; d++) {
    const day = addDays(now, -d);
    if (!isSchoolDay(day)) continue;
    const key = toISODate(day);
    for (const c of CLASSES) {
      const rec: Record<string, AttendanceStatus> = {};
      for (const s of students.filter((x) => x.currentClassId === c._id)) {
        const v = r();
        rec[s._id] = v < 0.86 ? "present" : "absent";
      }
      attendance[attendanceKey(c._id, key)] = rec;
    }
  }
  void today;

  const iso = (days: number, hour = 9) => { const d = addDays(now, days); d.setHours(hour, 0, 0, 0); return d.toISOString(); };

  const mathQs: Question[] = [
    { id: "q1", type: "mcq", text: "Simplify 3x + 5x − 2x.", options: ["6x", "10x", "4x", "8x"], correctIndex: 0, answerText: "", marks: 2 },
    { id: "q2", type: "mcq", text: "What is the value of 2³ × 2²?", options: ["16", "32", "64", "10"], correctIndex: 1, answerText: "", marks: 2 },
    { id: "q3", type: "true_false", text: "A triangle can have two right angles.", options: ["True", "False"], correctIndex: 1, answerText: "", marks: 1 },
    { id: "q4", type: "short", text: "Write 0.75 as a fraction in its lowest terms.", options: [], correctIndex: -1, answerText: "3/4", marks: 2 },
    { id: "q5", type: "mcq", text: "Solve for x: 2x + 6 = 14.", options: ["3", "4", "5", "8"], correctIndex: 1, answerText: "", marks: 3 },
  ];
  const theoryQs: Question[] = [
    ...mathQs.slice(0, 3),
    { id: "q6", type: "theory", text: "Show that the sum of the interior angles of a pentagon is 540°.", options: [], correctIndex: -1, answerText: "Divide into 3 triangles: 3 × 180° = 540°.", marks: 10 },
  ];

  const makeSubs = (classId: string, qs: Question[], count: number, theory: boolean) =>
    students.filter((s) => s.currentClassId === classId).slice(0, count).map((s, i) => {
      const answers: Record<string, string | number> = {};
      for (const q of qs) {
        if (q.type === "mcq" || q.type === "true_false") answers[q.id] = r() < 0.7 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
        else if (q.type === "short") answers[q.id] = r() < 0.6 ? q.answerText : "1/2";
        else answers[q.id] = "Split the pentagon into triangles from one vertex, giving 3 triangles, so 3 × 180 = 540.";
      }
      return { studentId: s._id, submittedAt: iso(-2, 10 + (i % 3)), answers, autoScore: autoScore(qs, answers), manualScore: null, reviewed: !theory };
    });

  const assessments: Assessment[] = [
    { id: "as1", title: "First CA Test — Algebraic Expressions", type: "ca", classId: "jss2a", subject: "Mathematics",
      instructions: "Answer all questions. Calculators are not allowed.", durationMinutes: 30, startAt: iso(-3), endAt: iso(-3, 11),
      status: "published", resultMode: "auto", resultsReleased: true, shuffleQuestions: true, questions: mathQs,
      submissions: makeSubs("jss2a", mathQs, 12, false), updatedAt: iso(-5), reviewNote: "" },
    { id: "as2", title: "Mid-term Test — Geometry", type: "ca", classId: "jss3b", subject: "Mathematics",
      instructions: "Answer all questions. Show your working for the theory question.", durationMinutes: 45, startAt: iso(-2), endAt: iso(-2, 12),
      status: "published", resultMode: "manual", resultsReleased: false, shuffleQuestions: false, questions: theoryQs,
      submissions: makeSubs("jss3b", theoryQs, 11, true), updatedAt: iso(-4), reviewNote: "" },
    { id: "as3", title: "First Term Examination", type: "exam", classId: "ss1c", subject: "Further Mathematics",
      instructions: "Section A: answer all objective questions.", durationMinutes: 90, startAt: iso(9), endAt: iso(9, 13),
      status: "pending", resultMode: "manual", resultsReleased: false, shuffleQuestions: true, questions: mathQs,
      submissions: [], updatedAt: iso(-1), reviewNote: "" },
    { id: "as4", title: "WAEC Mock — Paper 1", type: "mock", classId: "ss1c", subject: "Mathematics",
      instructions: "Choose the correct option.", durationMinutes: 60, startAt: iso(5), endAt: iso(5, 12),
      status: "approved", resultMode: "auto", resultsReleased: false, shuffleQuestions: true, questions: mathQs.slice(0, 3),
      submissions: [], updatedAt: iso(-2), reviewNote: "Approved by Academic Office." },
    { id: "as5", title: "Second CA — Indices", type: "ca", classId: "jss2a", subject: "Mathematics",
      instructions: "", durationMinutes: 20, startAt: iso(4), endAt: iso(4, 11),
      status: "draft", resultMode: "auto", resultsReleased: false, shuffleQuestions: false, questions: mathQs.slice(1, 3),
      submissions: [], updatedAt: iso(0), reviewNote: "" },
  ];

  const hwSubs = (classId: string, count: number, graded: number) =>
    students.filter((s) => s.currentClassId === classId).slice(0, count).map((s, i) => ({
      studentId: s._id, submittedAt: iso(-1, 8 + (i % 8)),
      content: `My solution: I factorised each expression step by step. For question 3, I grouped like terms first and got ${2 + (i % 5)}x.`,
      fileName: i % 3 === 0 ? `${s.lastName.toLowerCase()}_homework.pdf` : "",
      grade: i < graded ? 6 + (i % 5) : null, feedback: i < graded ? "Good working. Watch your signs." : "",
    }));

  const homework = [
    { id: "hw1", title: "Factorisation practice", classId: "jss2a", subject: "Mathematics",
      instructions: "Complete exercises 4.1–4.3 in the New General Mathematics textbook. Show all steps.",
      dueAt: iso(-1, 16), maxScore: 10, allowLate: true, status: "open" as const, createdAt: iso(-6), submissions: hwSubs("jss2a", 11, 4) },
    { id: "hw2", title: "Simple machines report", classId: "jss2a", subject: "Basic Technology",
      instructions: "Write a one-page report on three simple machines found at home, with sketches.",
      dueAt: iso(3, 16), maxScore: 20, allowLate: false, status: "open" as const, createdAt: iso(-2), submissions: hwSubs("jss2a", 5, 0) },
    { id: "hw3", title: "Sets and Venn diagrams", classId: "ss1c", subject: "Further Mathematics",
      instructions: "Solve the 10 problems on the worksheet shared in class.",
      dueAt: iso(-8, 16), maxScore: 10, allowLate: false, status: "closed" as const, createdAt: iso(-14), submissions: hwSubs("ss1c", 13, 13) },
  ];

  return {
    teacher: {
      _id: "t1", userId: "user-t1", schoolId: "school1", firstName: "Adaeze", lastName: "Nwankwo", employeeId: "TCH-2017-0217",
      phone: "+234 803 214 5567", address: "14 Ogunlana Drive, Surulere, Lagos",
      subjects: ["Mathematics", "English Language", "Basic Technology", "Further Mathematics"], currentClassId: "jss2a", baseSalary: 285000, joinDate: "2017-09-11T00:00:00.000Z", createdAt: stamp, updatedAt: stamp,
      qualification: "B.Sc. (Ed) Mathematics, University of Lagos", department: "Mathematics & Sciences",
      emergencyContact: { name: "Chukwuemeka Nwankwo", relationship: "Spouse", phone: "+234 802 998 1123" }, gender: "female", dateOfBirth: "1988-04-17",
    },
    user: { _id: "user-t1", email: "a.nwankwo@classynk.school", role: "teacher", schoolId: "school1" },
    classes: CLASSES, assignments, students, timetable, scores, attendance, assessments, homework,
    attendanceRecords: Object.entries(attendance).map(([key, register]) => {
      const [classId = "", date = ""] = key.split("|");
      const c = CLASSES.find((c) => c._id === classId)!;
      const entries = c.students.map((s) => ({ studentId: s.studentId, firstName: s.firstName, lastName: s.lastName, admissionNumber: s.admissionNumber, status: register[s.studentId] ?? "absent" as const }));
      const present = entries.filter((s) => s.status === "present").length;
      return { schoolId: c.schoolId, classId, classDisplayName: c.displayName, academicYear, semester: 1,
        date: `${date}T00:00:00.000Z`, markedBy: classId === "jss2a" ? "user-t1" : `user-${classId}`, markedAt: `${date}T08:00:00.000Z`,
        students: entries, summary: { total: entries.length, present, absent: entries.length - present, presentPercentage: Math.round(present / entries.length * 10000) / 100 }, createdAt: `${date}T08:00:00.000Z`, updatedAt: `${date}T08:00:00.000Z` };
    }),
    notifications: [
      { id: "n1", title: "Exam awaiting approval", body: "First Term Examination (SS 1C) was sent to the Academic Office.", at: iso(-1, 14), read: false, kind: "exam" },
      { id: "n2", title: "New submissions", body: "11 students submitted ‘Factorisation practice’.", at: iso(0, 8), read: false, kind: "assignment" },
      { id: "n3", title: "WAEC Mock approved", body: "Your mock test for SS 1C was approved and can now be published.", at: iso(-2, 11), read: false, kind: "admin" },
      { id: "n4", title: "Staff meeting", body: "Friday staff meeting moved to 2:30 pm in the main hall.", at: iso(-3, 9), read: true, kind: "info" },
    ],
    announcements: [
      { id: "an1", title: "First term examinations timetable", body: "Exams begin in two weeks. All exam questions must be submitted for approval by Friday.", at: iso(-2), from: "Academic Office", priority: "important" },
      { id: "an2", title: "Inter-house sports", body: "Classes end at 12 noon on the day of the inter-house sports competition.", at: iso(-5), from: "Principal", priority: "normal" },
      { id: "an3", title: "December salary schedule", body: "December salaries will be paid on the 20th ahead of the holidays.", at: iso(-7), from: "Bursary", priority: "normal" },
    ],
    salary: {
      basic: 285000, payGrade: "Grade Level 09, Step 3", bank: "Guaranty Trust Bank", accountNo: "•••• •• 4821",
      allowances: [{ name: "Housing", amount: 60000 }, { name: "Transport", amount: 25000 }, { name: "Teaching", amount: 20000 }, { name: "Form teacher", amount: 10000 }],
      deductions: [{ name: "PAYE tax", amount: 32400 }, { name: "Pension (8%)", amount: 22800 }, { name: "NHF (2.5%)", amount: 7125 }, { name: "Cooperative", amount: 10000 }],
      payslips: Array.from({ length: 8 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 25);
        const gross = 400000; const ded = 72325;
        return { id: `ps${i}`, month: d.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), paidOn: d.toISOString(),
          gross, deductions: ded, net: gross - ded, status: i === 0 ? ("processing" as const) : ("paid" as const), reference: `PAY-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}-0217` };
      }),
    },
    employment: {
      employmentType: "Full-time, permanent", dateJoined: "2017-09-11", designation: "Senior Teacher", department: "Mathematics & Sciences",
      supervisor: "Mr. Olumide Bakare (HOD)", yearsOfService: now.getFullYear() - 2017, contractEnd: "—", pensionId: "PEN100293847561", taxId: "TIN-23891104",
    },
  };
}
