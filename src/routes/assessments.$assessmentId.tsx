import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAssessmentById,
  submitAssessment,
  publishAssessment,
  closeAssessment,
  releaseAssessmentResults,
  deleteAssessment,
  reviewSubmission,
} from "../../api/assessments.api";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileQuestion,
  Loader2,
  Lock,
  Send,
  Unlock,
  Users,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  EmptyState,
  FieldError,
  PageHeader,
  Panel,
  StatCard,
  StatusBadge,
} from "@/components/portal/ui";
import { AssessmentForm } from "@/components/portal/assessment-form";
import { fmtDateTime, fmtTimeSpent } from "@/lib/dates";
import {
  answerIsCorrect,
  canEditAssessment,
  reviewScoreError,
  finalScore,
  studentCanSeeScore,
  totalMarks,
} from "@/lib/grading";
import { useLookups, usePortal } from "@/lib/portal-store";
import { toast } from "sonner";

export const Route = createFileRoute("/assessments/$assessmentId")({
  head: () => ({
    meta: [
      { title: "Assessment details · Classynk Teacher Portal" },
      {
        name: "description",
        content:
          "Preview assessment questions, review student submissions and manage result release.",
      },
      { property: "og:title", content: "Assessment details · Classynk Teacher Portal" },
      {
        property: "og:description",
        content:
          "Preview assessment questions, review student submissions and manage result release.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssessmentDetailPage,
});

function AssessmentDetailPage() {
  const { assessmentId } = Route.useParams();
  const { auth } = usePortal();
  const { studentName, studentById } = useLookups();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const actions = {
    submit: { request: submitAssessment, message: "Assessment submitted for approval" },
    publish: { request: publishAssessment, message: "Assessment published to students" },
    close: { request: closeAssessment, message: "Assessment closed" },
    release: { request: releaseAssessmentResults, message: "Results released to students" },
  };
  const transition = useMutation({
    mutationFn: (action: keyof typeof actions) => actions[action].request(assessmentId),
    onSuccess: async (_result, action) => {
      toast.success(actions[action].message);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["assessment", auth?.user.schoolId, auth?.user.id, assessmentId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["assessments", auth?.user.schoolId, auth?.user.id],
        }),
      ]);
    },
    onError: (error) => {
      const message =
        typeof error === "object" &&
        error !== null &&
        "message" in error &&
        typeof error.message === "string"
          ? error.message
          : "The assessment action failed. Please try again.";
      toast.error(message);
    },
    retry: false,
  });
  const assessmentQuery = useQuery({
    queryKey: ["assessment", auth?.user.schoolId, auth?.user.id, assessmentId],
    queryFn: () => getAssessmentById(assessmentId),
    retry: false,
  });
  const assessment = assessmentQuery.data;
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [reviewScore, setReviewScore] = useState(0);
  const [reviewError, setReviewError] = useState("");
  const selectedSubmission = assessment?.submissions.find((s) => s.studentId === selectedStudent);

  const refreshAssessment = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["assessment", auth?.user.schoolId, auth?.user.id, assessmentId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["assessments", auth?.user.schoolId, auth?.user.id],
      }),
    ]);
  const deletion = useMutation({
    mutationFn: () => deleteAssessment(assessmentId),
    onSuccess: async () => {
      toast.success("Assessment deleted");
      await queryClient.invalidateQueries({
        queryKey: ["assessments", auth?.user.schoolId, auth?.user.id],
      });
      await navigate({ to: "/assessments" });
      queryClient.removeQueries({
        queryKey: ["assessment", auth?.user.schoolId, auth?.user.id, assessmentId],
      });
    },
    onError: (error) =>
      toast.error(error.message || "Assessment could not be deleted. Please try again."),
    retry: false,
  });
  const review = useMutation({
    mutationFn: ({ studentId, score }: { studentId: string; score: number }) =>
      reviewSubmission(assessmentId, studentId, score),
    onSuccess: async () => {
      await refreshAssessment();
      toast.success("Submission review saved.");
      setSelectedStudent("");
    },
    onError: (error) =>
      setReviewError(error.message || "Submission review could not be saved. Please try again."),
    retry: false,
  });
  const actionPending = transition.isPending || deletion.isPending || review.isPending;

  useEffect(() => {
    if (selectedSubmission) {
      setReviewScore(finalScore(selectedSubmission));
      setReviewError("");
    }
  }, [selectedStudent]);

  if (assessmentQuery.isPending)
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-16 text-muted-foreground"
      >
        <Loader2 className="size-4 animate-spin" /> Loading assessment…
      </div>
    );
  if (assessmentQuery.isError)
    return (
      <EmptyState
        icon={FileQuestion}
        title={
          (assessmentQuery.error as { status?: number }).status === 404
            ? "Assessment not found"
            : "Assessment could not be loaded"
        }
        description={(assessmentQuery.error as { message?: string }).message || "Please try again."}
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => void assessmentQuery.refetch()}>
              Try again
            </Button>
            <Button asChild>
              <Link to="/assessments">Back to assessments</Link>
            </Button>
          </div>
        }
      />
    );
  if (!assessment)
    return (
      <EmptyState
        icon={FileQuestion}
        title="Assessment not found"
        description="The assessment is unavailable."
        action={
          <Button asChild>
            <Link to="/assessments">Back to assessments</Link>
          </Button>
        }
      />
    );
  const marks = assessment.totalMarks ?? totalMarks(assessment.questions);
  const average = assessment.submissions.length
    ? Math.round(
        assessment.submissions.reduce((sum, s) => sum + finalScore(s), 0) /
          assessment.submissions.length,
      )
    : 0;
  const needsReview = assessment.submissions.some((s) => !s.reviewed);
  const editable = canEditAssessment(assessment.status);

  function saveReview() {
    if (!selectedSubmission || actionPending) return;
    const error = reviewScoreError(reviewScore, marks);
    setReviewError(error);
    if (!error) review.mutate({ studentId: selectedStudent, score: reviewScore });
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" className="-ml-3">
        <Link to="/assessments">
          <ArrowLeft />
          All assessments
        </Link>
      </Button>
      <PageHeader
        eyebrow={`${assessment.type.toUpperCase()} · ${assessment.className || assessment.classId} · ${assessment.subject}`}
        title={assessment.title}
        description={`${assessment.startAt ? fmtDateTime(assessment.startAt) : "Not scheduled"}${assessment.endAt ? ` to ${fmtDateTime(assessment.endAt)}` : ""} · ${assessment.durationMinutes} minutes`}
        actions={
          <>
            <StatusBadge status={assessment.status} />
            {editable && (
              <Button
                variant="outline"
                disabled={actionPending}
                onClick={() => setEditing((v) => !v)}
              >
                <Edit3 />
                {editing ? "Close editor" : "Edit assessment"}
              </Button>
            )}
            {editable && !editing && (
              <Button
                variant="destructive"
                disabled={actionPending}
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 />
                Delete assessment
              </Button>
            )}
          </>
        }
      />
      {editing ? (
        <AssessmentForm
          assessment={assessment}
          onCancel={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Questions"
              value={assessment.questions.length}
              hint={`${marks} total marks`}
              icon={FileQuestion}
            />
            <StatCard
              label="Submissions"
              value={`${assessment.submissions.length}/${assessment.enrolledCount}`}
              hint="Students submitted"
              icon={Users}
            />
            <StatCard
              label="Average score"
              value={`${average}/${marks}`}
              hint="Using final reviewed scores"
              icon={CheckCircle2}
            />
            <StatCard
              label="Result visibility"
              value={
                assessment.resultMode === "auto"
                  ? "Instant"
                  : assessment.resultsReleased
                    ? "Released"
                    : "Hidden"
              }
              hint={
                assessment.resultMode === "auto"
                  ? "Immediately after submission"
                  : "Manual result release"
              }
              icon={assessment.resultMode === "auto" || assessment.resultsReleased ? Unlock : Lock}
              tone="accent"
            />
          </div>
          {assessment.reviewNote && (
            <div className="rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success">
              <span className="font-semibold">Academic Office:</span> {assessment.reviewNote}
            </div>
          )}
          <Panel title="Assessment workflow">
            <p className="mb-4 rounded-xl bg-muted p-3 text-sm text-muted-foreground">
              Changes and submission reviews are saved to your school. Only draft or pending
              assessments can be edited or deleted.
            </p>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="text-sm text-muted-foreground">
                {assessment.status === "draft" &&
                  "Save your questions, then submit the assessment to the Academic Office."}
                {assessment.status === "pending" &&
                  "The Academic Office is reviewing this assessment."}
                {assessment.status === "approved" &&
                  "Approved by the Academic Office. Publish it when you are ready for students to see it."}
                {assessment.status === "published" &&
                  "Students can access this assessment during its scheduled window."}
                {assessment.status === "closed" &&
                  "This assessment is closed to further submissions."}
              </div>
              <div className="flex flex-wrap gap-2">
                {assessment.status === "draft" && (
                  <Button disabled={actionPending} onClick={() => transition.mutate("submit")}>
                    {transition.isPending && transition.variables === "submit" ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Send />
                    )}
                    Submit for approval
                  </Button>
                )}
                {assessment.status === "approved" && (
                  <Button disabled={actionPending} onClick={() => transition.mutate("publish")}>
                    {transition.isPending && transition.variables === "publish" ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Unlock />
                    )}
                    Publish assessment
                  </Button>
                )}
                {assessment.status === "published" && (
                  <Button
                    variant="outline"
                    disabled={actionPending}
                    onClick={() => transition.mutate("close")}
                  >
                    {transition.isPending && transition.variables === "close" && (
                      <Loader2 className="animate-spin" />
                    )}
                    Close assessment
                  </Button>
                )}
                {assessment.resultMode === "manual" &&
                  !assessment.resultsReleased &&
                  (assessment.status === "published" || assessment.status === "closed") && (
                    <Button disabled={actionPending} onClick={() => transition.mutate("release")}>
                      {transition.isPending && transition.variables === "release" ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Unlock />
                      )}
                      Release results
                    </Button>
                  )}
              </div>
            </div>
            {assessment.resultMode === "manual" && !assessment.resultsReleased && needsReview && (
              <p className="mt-3 text-xs text-muted-foreground">
                Review all theory submissions before releasing results.
              </p>
            )}
          </Panel>
          <Panel
            title="Question paper"
            action={
              <span className="text-xs text-muted-foreground">
                {assessment.shuffleQuestions ? "Questions shuffled" : "Fixed question order"}
              </span>
            }
          >
            <p className="mb-5 rounded-xl bg-muted p-4 text-sm">
              {assessment.instructions || "No student instructions."}
            </p>
            <ol className="space-y-5">
              {assessment.questions.map((q, i) => (
                <li key={q.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      {q.sectionTitle &&
                        (i === 0 ||
                          assessment.questions[i - 1]?.sectionTitle !== q.sectionTitle) && (
                          <h3 className="mb-2 font-semibold">{q.sectionTitle}</h3>
                        )}
                      <p className="font-medium">
                        {i + 1}. {q.text}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">{q.marks} marks</span>
                  </div>
                  {q.imageUrl && /^https:\/\//i.test(q.imageUrl) && (
                    <img
                      src={q.imageUrl}
                      alt={`Illustration for question ${i + 1}`}
                      width={640}
                      height={360}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="mt-3 aspect-video w-full max-w-lg rounded-lg border object-contain"
                    />
                  )}
                  {q.acceptedAnswers?.length ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Accepted answers: {q.acceptedAnswers.join(", ")}
                    </p>
                  ) : null}
                  {q.identificationAnswer && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Identification answer: {q.identificationAnswer}
                    </p>
                  )}
                  {q.options.length > 0 && (
                    <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                      {q.options.map((o, oi) => (
                        <li
                          key={oi}
                          className={`rounded-lg border px-3 py-2 text-sm ${q.correctIndex === oi ? "border-success/40 bg-success/10" : ""}`}
                        >
                          {String.fromCharCode(65 + oi)}. {o}
                          {q.correctIndex === oi && (
                            <span className="ml-2 text-xs font-medium text-success">Correct</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {q.answerText && (
                    <p className="mt-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                      <span className="font-semibold">Answer guide:</span> {q.answerText}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </Panel>
          <Panel
            title="Student submissions"
            action={needsReview && <StatusBadge status="ungraded" label="Review needed" />}
          >
            {assessment.submissions.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No submissions yet"
                description="Student submissions will appear here after the assessment starts."
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead className="text-right">Auto score</TableHead>
                      <TableHead className="text-right">Final score</TableHead>
                      <TableHead>Review</TableHead>
                      <TableHead>Student view</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assessment.submissions.map((submission) => (
                      <TableRow key={submission.studentId}>
                        <TableCell className="font-medium">
                          {submission.studentName || studentName(submission.studentId)}
                        </TableCell>
                        <TableCell>{fmtDateTime(submission.submittedAt)}</TableCell>
                        <TableCell className="text-right">
                          {submission.autoScore}/{marks}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {finalScore(submission)}/{marks}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={submission.reviewed ? "graded" : "ungraded"} />
                        </TableCell>
                        <TableCell className="text-sm">
                          {studentCanSeeScore(assessment) ? "Score visible" : "Score hidden"}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={actionPending}
                            onClick={() => setSelectedStudent(submission.studentId)}
                          >
                            <Eye />
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Panel>
        </>
      )}

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!deletion.isPending) setDeleteOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete assessment?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes {assessment.title}. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletion.isPending}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={actionPending || !editable}
              onClick={() => {
                if (editable && !actionPending) deletion.mutate();
              }}
            >
              {deletion.isPending && <Loader2 className="animate-spin" />}Confirm deletion
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog
        open={!!selectedSubmission}
        onOpenChange={(open) => {
          if (!open && !review.isPending) setSelectedStudent("");
        }}
      >
        <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Review {selectedSubmission?.studentName || studentName(selectedStudent)}
            </DialogTitle>
            <DialogDescription>
              {assessment.title} · {marks} total marks
            </DialogDescription>
          </DialogHeader>
          {selectedSubmission && (
            <>
              <section
                aria-label="Submission overview"
                className="rounded-xl border bg-muted/40 p-4"
              >
                <h3 className="mb-4 font-semibold">Submission overview</h3>
                <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3 [&_dt]:text-xs [&_dt]:text-muted-foreground [&_dd]:mt-1 [&_dd]:font-medium [&_dd]:break-words">
                  <div>
                    <dt>Student name</dt>
                    <dd>{selectedSubmission.studentName || studentName(selectedStudent)}</dd>
                  </div>
                  <div>
                    <dt>Admission number</dt>
                    <dd>
                      {selectedSubmission.admissionNumber ||
                        studentById.get(selectedStudent)?.admissionNumber ||
                        "Not available"}
                    </dd>
                  </div>
                  <div>
                    <dt>Student ID</dt>
                    <dd className="break-all">{selectedSubmission.studentId}</dd>
                  </div>
                  <div>
                    <dt>Submitted at</dt>
                    <dd>
                      {selectedSubmission.submittedAt
                        ? fmtDateTime(selectedSubmission.submittedAt)
                        : "Not available"}
                    </dd>
                  </div>
                  <div>
                    <dt>Time spent</dt>
                    <dd>{fmtTimeSpent(selectedSubmission.timeSpentSeconds)}</dd>
                  </div>
                  <div>
                    <dt>Tab violations</dt>
                    <dd>{selectedSubmission.tabViolations ?? "Not available"}</dd>
                  </div>
                  <div>
                    <dt>Auto score</dt>
                    <dd>
                      {selectedSubmission.autoScore}/{marks}
                    </dd>
                  </div>
                  <div>
                    <dt>Manual score</dt>
                    <dd>
                      {selectedSubmission.manualScore == null
                        ? "Not set"
                        : `${selectedSubmission.manualScore}/${marks}`}
                    </dd>
                  </div>
                  <div>
                    <dt>Final score</dt>
                    <dd>
                      {finalScore(selectedSubmission)}/{marks}
                    </dd>
                  </div>
                  <div>
                    <dt>Review status</dt>
                    <dd>
                      <StatusBadge
                        status={selectedSubmission.reviewed ? "graded" : "ungraded"}
                        label={selectedSubmission.reviewed ? "Reviewed" : "Pending review"}
                      />
                    </dd>
                  </div>
                </dl>
              </section>
              <div className="space-y-5">
                {assessment.questions.map((q, i) => {
                  const answer = selectedSubmission.answers[q.id];
                  const correct = answerIsCorrect(q, answer);
                  return (
                    <div key={q.id} className="rounded-xl border p-4">
                      <p className="text-sm font-medium">
                        {i + 1}. {q.text}
                      </p>
                      <p className="mt-2 text-sm">
                        <span className="text-muted-foreground">Student answer: </span>
                        {typeof answer === "number" && q.options[answer]
                          ? q.options[answer]
                          : String(answer ?? "No answer")}
                      </p>
                      {q.type !== "theory" && (
                        <p
                          className={`mt-1 text-xs ${correct ? "text-success" : "text-destructive"}`}
                        >
                          {correct ? "Correct" : "Not correct"} · {q.marks} marks available
                        </p>
                      )}
                      {q.type === "theory" && (
                        <p className="mt-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                          Guide: {q.answerText || "No model answer provided."}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="rounded-xl bg-secondary p-4">
                <Label htmlFor="review-score">Final score (out of {marks})</Label>
                <Input
                  id="review-score"
                  type="number"
                  min={0}
                  max={marks}
                  value={reviewScore}
                  disabled={review.isPending}
                  onChange={(e) => setReviewScore(Number(e.target.value))}
                  className="mt-2 bg-card"
                />
                <FieldError message={reviewError} />
                <p className="mt-2 text-xs text-muted-foreground">
                  Saving marks this submission as reviewed. You can adjust the automatic score where
                  needed.
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  disabled={review.isPending}
                  onClick={() => setSelectedStudent("")}
                >
                  Cancel
                </Button>
                <Button onClick={saveReview} disabled={actionPending}>
                  {review.isPending && <Loader2 className="animate-spin" />}Save review
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
