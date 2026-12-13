export type AttendanceStatus = "present" | "absent" | "late" | "excused";
export type AssessmentType = "ca" | "exam" | "mock";
export type AssessmentStatus = "draft" | "pending" | "approved" | "published" | "closed";
export type QuestionType = "mcq" | "true_false" | "short" | "theory";
export type ResultMode = "auto" | "manual";

export interface Teacher {
  id: string; firstName: string; lastName: string; title: string; staffId: string;
  email: string; phone: string; address: string; bio: string; qualification: string;
  department: string; emergencyName: string; emergencyPhone: string; gender: string; dateOfBirth: string;
}
export interface SchoolClass { id: string; name: string; level: string; room: string; isFormClass: boolean; }
export interface TeachingAssignment { classId: string; subject: string; }
export interface Student {
  id: string; firstName: string; lastName: string; admissionNo: string; classId: string;
  gender: "Male" | "Female"; dateOfBirth: string; guardian: string; guardianPhone: string; address: string;
  notes: string;
}
export interface TimetableSlot { id: string; day: number; start: string; end: string; classId: string; subject: string; room: string; }
export interface ScoreRecord { studentId: string; subject: string; ca1: number; ca2: number; exam: number; }
export interface Question {
  id: string; type: QuestionType; text: string; options: string[]; correctIndex: number;
  answerText: string; marks: number;
}
export interface AssessmentSubmission {
  studentId: string; submittedAt: string; answers: Record<string, string | number>;
  autoScore: number; manualScore: number | null; reviewed: boolean;
}
export interface Assessment {
  id: string; title: string; type: AssessmentType; classId: string; subject: string;
  instructions: string; durationMinutes: number; startAt: string; endAt: string;
  status: AssessmentStatus; resultMode: ResultMode; resultsReleased: boolean;
  shuffleQuestions: boolean; questions: Question[]; submissions: AssessmentSubmission[];
  updatedAt: string; reviewNote: string;
}
export interface AssignmentSubmission {
  studentId: string; submittedAt: string; content: string; fileName: string;
  grade: number | null; feedback: string;
}
export interface Assignment {
  id: string; title: string; classId: string; subject: string; instructions: string;
  dueAt: string; maxScore: number; allowLate: boolean; status: "open" | "closed";
  createdAt: string; submissions: AssignmentSubmission[];
}
export interface Notification { id: string; title: string; body: string; at: string; read: boolean; kind: "info" | "exam" | "assignment" | "admin"; }
export interface Announcement { id: string; title: string; body: string; at: string; from: string; priority: "normal" | "important"; }
export interface Payslip {
  id: string; month: string; paidOn: string; gross: number; deductions: number; net: number;
  status: "paid" | "processing"; reference: string;
}
export interface SalaryInfo {
  basic: number; allowances: { name: string; amount: number }[]; deductions: { name: string; amount: number }[];
  bank: string; accountNo: string; payGrade: string; payslips: Payslip[];
}
export interface Employment {
  employmentType: string; dateJoined: string; designation: string; department: string;
  supervisor: string; yearsOfService: number; contractEnd: string; pensionId: string; taxId: string;
}
export type AttendanceMap = Record<string, Record<string, AttendanceStatus>>;

export interface PortalData {
  teacher: Teacher; classes: SchoolClass[]; assignments: TeachingAssignment[]; students: Student[];
  timetable: TimetableSlot[]; scores: ScoreRecord[]; attendance: AttendanceMap;
  assessments: Assessment[]; homework: Assignment[]; notifications: Notification[];
  announcements: Announcement[]; salary: SalaryInfo; employment: Employment;
}
