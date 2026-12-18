export type AttendanceStatus = "present" | "absent";
export type AssessmentType = "ca" | "exam" | "mock" | "practice";
export type AssessmentStatus = "draft" | "pending" | "approved" | "published" | "closed";
export type QuestionType =
  "mcq" | "fill_in_the_gap" | "image_identification" | "true_false" | "short" | "theory";
export type ResultMode = "auto" | "manual";

export interface Teacher {
  _id: string;
  userId: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  employeeId: string;
  phone?: string;
  address?: string;
  qualification: string;
  subjects: string[];
  department?: string;
  emergencyContact?: { name?: string; relationship?: string; phone?: string };
  gender: "male" | "female" | "other";
  dateOfBirth?: string;
  currentClassId: string | null;
  baseSalary: number;
  joinDate: string;
  profilePhoto?: string;
  createdAt: string;
  updatedAt: string;
}
export interface ClassStudent {
  studentId: string;
  admissionNumber: string;
  firstName: string;
  lastName: string;
  gender: "male" | "female" | "other";
  status: "active" | "moved" | "removed" | "graduated";
  joinedAt: string;
  leftAt?: string;
  leftReason?: string;
}
export interface SchoolClass {
  _id: string;
  schoolId: string;
  name: string;
  arm: string;
  displayName: string;
  group: "kindergarten" | "nursery" | "primary" | "secondary";
  academicYear: string;
  classTeacher: {
    teacherId?: string;
    firstName?: string;
    lastName?: string;
    employeeId?: string;
    photoUrl?: string;
  };
  students: ClassStudent[];
  capacity: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  /** Demo-only timetable display details, not backend fields. */
  level: string;
  room: string;
}
export interface TeachingAssignment {
  classId: string;
  subject: string;
}
export interface Student {
  _id: string;
  userId: string;
  schoolId: string;
  firstName: string;
  lastName: string;
  admissionNumber: string;
  currentClassId: string;
  gender: "male" | "female" | "other";
  age: number;
  dateOfBirth: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail?: string;
  address: string;
  enrollmentDate: string;
  currentAcademicYear: string | null;
  isGraduated: boolean;
  profilePhoto?: string;
  department?: string;
  createdAt: string;
  updatedAt: string;
  /** Demo-only teacher notes, not a backend student field. */
  notes: string;
}
export interface TimetableSlot {
  id: string;
  day: number;
  start: string;
  end: string;
  classId: string;
  subject: string;
  room: string;
}
export interface ScoreRecord {
  studentId: string;
  subject: string;
  ca1: number;
  ca2: number;
  exam: number;
}
export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options: string[];
  correctIndex: number;
  answerText: string;
  marks: number;
  acceptedAnswers?: string[];
  imageUrl?: string;
  identificationAnswer?: string;
  sectionTitle?: string;
}
export interface AssessmentSubmission {
  studentId: string;
  studentName?: string;
  admissionNumber?: string;
  tabViolations?: number;
  timeSpentSeconds?: number;
  submittedAt: string;
  answers: Record<string, string | number>;
  autoScore: number;
  manualScore: number | null;
  finalScore?: number;
  reviewed: boolean;
}
export interface Assessment {
  id: string;
  title: string;
  type: AssessmentType;
  classId: string;
  subject: string;
  instructions: string;
  durationMinutes: number;
  startAt: string;
  endAt: string;
  status: AssessmentStatus;
  resultMode: ResultMode;
  resultsReleased: boolean;
  shuffleQuestions: boolean;
  questions: Question[];
  submissions: AssessmentSubmission[];
  updatedAt: string;
  reviewNote: string;
  academicYear?: string;
  semester?: 1 | 2;
  maxTabViolations?: number;
}
export interface AssignmentSubmission {
  studentId: string;
  submittedAt: string;
  content: string;
  fileName: string;
  grade: number | null;
  feedback: string;
}
export interface Assignment {
  id: string;
  title: string;
  classId: string;
  subject: string;
  instructions: string;
  dueAt: string;
  maxScore: number;
  allowLate: boolean;
  status: "open" | "closed";
  createdAt: string;
  submissions: AssignmentSubmission[];
}
export interface Notification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  kind: "info" | "exam" | "assignment" | "admin";
}
export interface Announcement {
  id: string;
  title: string;
  body: string;
  at: string;
  from: string;
  priority: "normal" | "important";
}
export interface Payslip {
  id: string;
  month: string;
  paidOn: string;
  gross: number;
  deductions: number;
  net: number;
  status: "paid" | "processing";
  reference: string;
}
export interface SalaryInfo {
  basic: number;
  allowances: { name: string; amount: number }[];
  deductions: { name: string; amount: number }[];
  bank: string;
  accountNo: string;
  payGrade: string;
  payslips: Payslip[];
}
export interface Employment {
  employmentType: string;
  dateJoined: string;
  designation: string;
  department: string;
  supervisor: string;
  yearsOfService: number;
  contractEnd: string;
  pensionId: string;
  taxId: string;
}
export type AttendanceMap = Record<string, Record<string, AttendanceStatus>>;
export interface AttendanceRecord {
  schoolId: string;
  classId: string;
  classDisplayName: string;
  academicYear: string;
  semester: 1 | 2;
  date: string;
  markedBy: string;
  markedAt: string;
  lastEditedAt?: string;
  students: {
    studentId: string;
    firstName: string;
    lastName: string;
    admissionNumber: string;
    status: AttendanceStatus;
  }[];
  summary: { total: number; present: number; absent: number; presentPercentage: number };
  createdAt: string;
  updatedAt: string;
}

export interface PortalData {
  teacher: Teacher;
  user: { _id: string; email: string; role: "teacher"; schoolId: string };
  classes: SchoolClass[];
  assignments: TeachingAssignment[];
  students: Student[];
  timetable: TimetableSlot[];
  scores: ScoreRecord[];
  attendance: AttendanceMap;
  attendanceRecords: AttendanceRecord[];
  assessments: Assessment[];
  homework: Assignment[];
  notifications: Notification[];
  announcements: Announcement[];
  salary: SalaryInfo;
  employment: Employment;
}
