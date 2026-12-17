import axiosClient from "../api/axiosInstance";
import type { Assessment } from "../src/lib/types";

const assessmentsRoute = "/cbt/assessments";

/** Assessment as returned by the CBT backend, including its summary fields. */
export interface ApiAssessment extends Assessment {
  className: string;
  createdAt: string;
  createdBy: string;
  totalMarks: number;
  questionCount: number;
  enrolledCount: number;
}

export const getAssessments = async (): Promise<ApiAssessment[]> => {
  const response = await axiosClient.get(assessmentsRoute);
  return response.data.data ?? [];
};

export const getAssessmentById = async (assessmentId: string): Promise<ApiAssessment> => {
  const response = await axiosClient.get(
    `${assessmentsRoute}/${encodeURIComponent(assessmentId)}`,
  );
  return response.data.data;
};
