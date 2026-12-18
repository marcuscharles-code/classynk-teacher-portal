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

/** Lifecycle actions refer to the saved paper by ID; never resend its questions. */
const transitionAssessment = async (assessmentId: string, action: string): Promise<void> => {
  await axiosClient.post(
    `${assessmentsRoute}/${encodeURIComponent(assessmentId)}/${action}`,
    {},
  );
};

export const submitAssessment = (assessmentId: string) =>
  transitionAssessment(assessmentId, "submit");
export const publishAssessment = (assessmentId: string) =>
  transitionAssessment(assessmentId, "publish");
export const closeAssessment = (assessmentId: string) =>
  transitionAssessment(assessmentId, "close");
export const releaseAssessmentResults = (assessmentId: string) =>
  transitionAssessment(assessmentId, "release-results");
