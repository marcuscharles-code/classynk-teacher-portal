import axiosClient from "../api/axiosInstance";
import type { Assessment, Question } from "../src/lib/types";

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

export type CreateAssessmentPayload = Pick<
  Assessment,
  | "title"
  | "type"
  | "classId"
  | "subject"
  | "instructions"
  | "durationMinutes"
  | "startAt"
  | "endAt"
  | "resultMode"
  | "shuffleQuestions"
> & {
  academicYear: string;
  semester: 1 | 2;
  maxTabViolations: number;
  questions: (Pick<Question, "type" | "text" | "marks"> &
    Partial<
      Pick<
        Question,
        | "sectionTitle"
        | "options"
        | "correctIndex"
        | "acceptedAnswers"
        | "imageUrl"
        | "identificationAnswer"
        | "answerText"
      >
    >)[];
};

export const createAssessment = async (
  payload: CreateAssessmentPayload,
): Promise<ApiAssessment> => {
  const response = await axiosClient.post(assessmentsRoute, payload);
  const paper = response.data.data as ApiAssessment | undefined;
  if (!paper?.id)
    throw new Error(
      "The server did not return the created assessment ID. Check the assessments list before retrying.",
    );
  return paper;
};

export const getAssessments = async (): Promise<ApiAssessment[]> => {
  const response = await axiosClient.get(assessmentsRoute);
  return response.data.data ?? [];
};

export const getAssessmentById = async (assessmentId: string): Promise<ApiAssessment> => {
  const response = await axiosClient.get(`${assessmentsRoute}/${encodeURIComponent(assessmentId)}`);
  return response.data.data;
};

/** Lifecycle actions refer to the saved paper by ID; never resend its questions. */
const transitionAssessment = async (assessmentId: string, action: string): Promise<void> => {
  await axiosClient.post(`${assessmentsRoute}/${encodeURIComponent(assessmentId)}/${action}`, {});
};

export const submitAssessment = (assessmentId: string) =>
  transitionAssessment(assessmentId, "submit");
export const publishAssessment = (assessmentId: string) =>
  transitionAssessment(assessmentId, "publish");
export const closeAssessment = (assessmentId: string) =>
  transitionAssessment(assessmentId, "close");
export const releaseAssessmentResults = (assessmentId: string) =>
  transitionAssessment(assessmentId, "release-results");

/** Existing backend endpoints; permissions and writes remain on the school API. */
export const updateAssessment = async (
  assessmentId: string,
  payload: CreateAssessmentPayload,
): Promise<void> => {
  await axiosClient.put(`${assessmentsRoute}/${encodeURIComponent(assessmentId)}`, payload);
};
export const deleteAssessment = async (assessmentId: string): Promise<void> => {
  await axiosClient.delete(`${assessmentsRoute}/${encodeURIComponent(assessmentId)}`);
};
export const reviewSubmission = async (
  assessmentId: string,
  studentId: string,
  score: number,
): Promise<void> => {
  await axiosClient.patch(
    `${assessmentsRoute}/${encodeURIComponent(assessmentId)}/submissions/${encodeURIComponent(studentId)}/review`,
    { score },
  );
};
