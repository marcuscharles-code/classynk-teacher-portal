import axiosClient from "../api/axiosInstance";

const attendanceRoute = "/attendance";

export interface AttendanceStudent {
  studentId: string;
  firstName: string;
  lastName: string;
  admissionNumber: string;
  status: "present" | "absent";
}

export interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  presentPercentage: number;
}

export interface AttendanceRecord {
  _id: string;
  classId: string;
  classDisplayName: string;
  academicYear: string;
  semester: number;
  date: string;
  students?: AttendanceStudent[];
  summary: AttendanceSummary;
  markedAt?: string;
  markedBy?: string;
  lastEditedAt?: string;
}

export interface ClassAttendanceResponse {
  records: AttendanceRecord[];
  periodStats: {
    totalSchoolDays: number;
    avgPresent: number;
    avgPresentPct: number;
    totalPresent: number;
    totalAbsent: number;
  };
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface MarkAttendancePayload {
  classId: string;
  academicYear: string;
  semester: number;
  presentStudentIds: string[];
}

export interface EditAttendancePayload {
  presentStudentIds: string[];
}

export const markAttendance = async (payload: MarkAttendancePayload): Promise<AttendanceRecord> => {
  try {
    const response = await axiosClient.post(attendanceRoute, payload);
    return response.data.data;
  } catch (error) {
    console.error("Mark attendance error:", error);
    throw error;
  }
};

export const editAttendance = async (
  recordId: string,
  payload: EditAttendancePayload,
): Promise<AttendanceRecord> => {
  try {
    const response = await axiosClient.patch(`${attendanceRoute}/${recordId}`, payload);
    return response.data.data;
  } catch (error) {
    console.error("Edit attendance error:", error);
    throw error;
  }
};

export const getClassAttendance = async (
  classId: string,
  params?: {
    academicYear?: string;
    semester?: number;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  },
): Promise<ClassAttendanceResponse> => {
  try {
    const response = await axiosClient.get(`${attendanceRoute}/class/${classId}`, { params });
    return response.data.data;
  } catch (error) {
    console.error("Get class attendance error:", error);
    throw error;
  }
};

export const getAttendanceRecord = async (recordId: string): Promise<AttendanceRecord> => {
  try {
    const response = await axiosClient.get(`${attendanceRoute}/record/${recordId}`);
    return response.data.data;
  } catch (error) {
    console.error("Get attendance record error:", error);
    throw error;
  }
};
