import axiosClient from "../api/axiosInstance";

export interface MarkAttendancePayload {
  classId: string;
  academicYear: string;
  semester: number;
  presentStudentIds: string[];
}

export interface GetAttandanceRecords {
  classId: string;
  academicYear: string;
  semester: number;
  startDate?: string;
  endDate?: string;
}

export const getMyclass = async () => {
  try {
    const response = await axiosClient.get(`/classes`);
    return response.data;
  } catch (error) {
    console.error("error getting my form class", error);
    throw error;
  }
};

export const getClassById = async (classId: string) => {
  try {
    const response = await axiosClient.get(`/classes/${classId}`);
    return response.data.data;
  } catch (error) {
    console.error("Error getting class by id:", error);
    throw error;
  }
};

export const markAttendance = async (payload: MarkAttendancePayload) => {
  try {
    const res = await axiosClient.post("/attendance", payload);
    return res.data;
  } catch (error) {
    console.error("Error creating attandance:", error);
    throw error;
  }
};

export const getClassAttendance = async ({
  classId,
  academicYear,
  semester,
  startDate,
  endDate,
}: GetAttandanceRecords) => {
  try {
    const params = new URLSearchParams({
      academicYear,
      semester: String(semester),
      ...(startDate && { startDate }),
      ...(endDate && { endDate }),
    });

    const res = await axiosClient.get(`/attendance/class/${classId}?${params.toString()}`);
    return res.data;
  } catch (error) {
    console.error("Error fetching class attendance:", error);
    throw error;
  }
};

export const getAttendanceRecord = async (recordId: string) => {
  try {
    const res = await axiosClient.get(`/attendance/record/${recordId}`);
    return res.data;
  } catch (error) {
    console.error("Error fetching attendance record:", error);
    throw error;
  }
};
