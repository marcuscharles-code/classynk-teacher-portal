import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { createAssessment, submitAssessment, updateAssessment } from "../../../api/assessments.api";
import {
  assessmentCreationPayload,
  questionImageFileFromBase64,
  uploadAttachedImages,
  validateQuestionImage,
} from "@/lib/assessment-upload";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Eye,
  Loader2,
  Plus,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Panel } from "@/components/portal/ui";
import { toLocalInput } from "@/lib/dates";
import { createQuestion, moveQuestion, questionIssues } from "@/lib/question-builder";
import { canEditAssessment, totalMarks, validateAssessment } from "@/lib/grading";
import { newId, usePortal } from "@/lib/portal-store";
import { AIQuestionAssistant } from "@/components/portal/ai-question-assistant";
import { mergeAIQuestions, questionFromAIDraft } from "@/lib/question-assistant.utils";
import type { AIQuestionAcceptMode } from "@/lib/question-assistant.utils";
import type { AIQuestionDraft } from "@/lib/question-assistant.schemas";
import type { Assessment, AssessmentType, Question, QuestionType, ResultMode } from "@/lib/types";

interface AssessmentFormProps {
  assessment?: Assessment;
  onCancel?: () => void;
  onSaved?: (id: string) => void;
}

interface Draft {
  title: string;
  type: AssessmentType;
  classId: string;
  subject: string;
  instructions: string;
  durationMinutes: number;
  startAt: string;
  endAt: string;
  resultMode: ResultMode;
  shuffleQuestions: boolean;
  questions: Question[];
  academicYear: string;
  semester: 1 | 2;
  maxTabViolations: number;
}

const TYPE_LABEL: Record<QuestionType, string> = {
  mcq: "Multiple choice",
  fill_in_the_gap: "Fill in the gap",
  image_identification: "Image identification",
  true_false: "True / false (legacy)",
  short: "Short answer (legacy)",
  theory: "Theory / essay (legacy)",
};

function AttachedImage({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const preview = URL.createObjectURL(file);
    setUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [file]);
  return url ? (
    <img
      src={url}
      alt="Attached question illustration"
      width={640}
      height={360}
      loading="lazy"
      className="mt-3 aspect-video w-full max-w-lg rounded-lg border object-contain"
    />
  ) : null;
}

function QuestionImage({ url }: { url: string | undefined }) {
  const [failedUrl, setFailedUrl] = useState("");
  if (!url || !/^https:\/\/[^\s]+$/i.test(url)) return null;
  if (failedUrl === url)
    return (
      <p className="mt-2 text-sm text-destructive">Image could not load. Check the image URL.</p>
    );
  return (
    <img
      src={url}
      alt="Question illustration"
      width={640}
      height={360}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(url)}
      className="mt-3 aspect-video w-full max-w-lg rounded-lg border object-contain"
    />
  );
}

export function AssessmentForm({ assessment, onCancel, onSaved }: AssessmentFormProps) {
  const { data, hydrated, auth } = usePortal();
  const queryClient = useQueryClient();
  const profile =
    typeof auth?.profile === "object" && auth.profile !== null
      ? (auth.profile as { currentClassId?: unknown; subjects?: unknown })
      : null;
  const classes = assessment
    ? [
        {
          _id: assessment.classId,
          displayName:
            (assessment as Assessment & { className?: string }).className || assessment.classId,
        },
      ]
    : typeof profile?.currentClassId === "string" && profile.currentClassId
      ? [{ _id: profile.currentClassId, displayName: "Assigned class" }]
      : [];
  const assignedSubjects = assessment
    ? [assessment.subject]
    : Array.isArray(profile?.subjects)
      ? profile.subjects.filter((s): s is string => typeof s === "string")
      : [];
  const initialClass = assessment?.classId ?? classes[0]?._id ?? "";
  const initialSubject = assessment?.subject ?? assignedSubjects[0] ?? "";
  const [draft, setDraft] = useState<Draft>(() =>
    assessment
      ? {
          title: assessment.title,
          type: assessment.type,
          classId: assessment.classId,
          subject: assessment.subject,
          instructions: assessment.instructions,
          durationMinutes: assessment.durationMinutes,
          startAt: toLocalInput(assessment.startAt),
          endAt: toLocalInput(assessment.endAt),
          resultMode: assessment.resultMode,
          shuffleQuestions: assessment.shuffleQuestions,
          questions: structuredClone(assessment.questions),
          academicYear: assessment.academicYear ?? data.classes[0]?.academicYear ?? "",
          semester: assessment.semester ?? 1,
          maxTabViolations: assessment.maxTabViolations ?? 3,
        }
      : {
          title: "",
          type: "ca",
          classId: initialClass,
          subject: initialSubject,
          instructions: "",
          durationMinutes: 30,
          startAt: "",
          endAt: "",
          resultMode: "auto",
          shuffleQuestions: false,
          questions: [createQuestion("q-initial")],
          academicYear: data.classes[0]?.academicYear ?? "",
          semester: 1,
          maxTabViolations: 3,
        },
  );
  const [active, setActive] = useState(0);
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchCount, setBatchCount] = useState(10);
  const [batchMarks, setBatchMarks] = useState(2);
  const [batchSection, setBatchSection] = useState("");
  const [batchError, setBatchError] = useState("");
  const [issues, setIssues] = useState<string[]>([]);
  const [busy, setBusy] = useState<"draft" | "submit" | "">("");
  const savingLock = useRef(false);
  const [imageFiles, setImageFiles] = useState<Record<string, File>>({});
  const imageCache = useRef(new Map<File, string>());
  const [stage, setStage] = useState("");
  const [createdId, setCreatedId] = useState("");
  function acceptAIDraft(
    drafts: (AIQuestionDraft & { illustration?: File })[],
    mode: AIQuestionAcceptMode,
  ) {
    const generated = drafts.map((draft) => questionFromAIDraft(draft, newId("q")));
    const attached: Record<string, File> = {};
    drafts.forEach((draft, index) => {
      const question = generated[index];
      if (draft.illustration && question) attached[question.id] = draft.illustration;
    });
    setDraft((current) => ({
      ...current,
      questions: mergeAIQuestions(current.questions, generated, mode),
    }));
    setImageFiles((current) => ({ ...(mode === "replace" ? {} : current), ...attached }));
    if (mode === "replace") imageCache.current.clear();
    setActive(mode === "append" ? draft.questions.length : 0);
    setIssues([]);
    toast.success(
      mode === "append"
        ? `${generated.length} AI questions added to your paper`
        : `${generated.length} AI questions replaced the current list`,
    );
  }
  const creation = useMutation({ mutationFn: createAssessment, retry: false });
  const updating = useMutation({
    mutationFn: (payload: Parameters<typeof updateAssessment>[1]) =>
      updateAssessment(assessment!.id, payload),
    retry: false,
  });
  function clearAttachment(id: string) {
    setImageFiles((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }
  const subjects = assignedSubjects;
  const readyCount = draft.questions.filter(
    (q) => questionIssues(q, !!imageFiles[q.id]).length === 0,
  ).length;
  const marks = totalMarks(draft.questions);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  function updateQuestion(id: string, patch: Partial<Question>) {
    update(
      "questions",
      draft.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
    );
  }
  function changeQuestionType(question: Question, type: QuestionType) {
    updateQuestion(question.id, {
      type,
      options:
        type === "mcq"
          ? question.type === "mcq"
            ? question.options
            : ["", "", "", ""]
          : type === "true_false"
            ? ["True", "False"]
            : [],
      correctIndex: type === "mcq" || type === "true_false" ? 0 : -1,
      answerText: "",
      acceptedAnswers: [],
      identificationAnswer: "",
      marks: type === "theory" ? 10 : question.marks,
    });
  }

  function addQuestions() {
    if (
      !Number.isInteger(batchCount) ||
      batchCount < 1 ||
      batchCount > 100 ||
      !Number.isFinite(batchMarks) ||
      batchMarks <= 0
    ) {
      setBatchError("Add 1–100 questions at a time, with marks greater than 0.");
      return;
    }
    const questions = Array.from({ length: batchCount }, () => ({
      ...createQuestion(newId("q"), "mcq", batchMarks),
      sectionTitle: batchSection.trim(),
    }));
    setActive(draft.questions.length);
    update("questions", [...draft.questions, ...questions]);
    setBatchOpen(false);
    setBatchError("");
  }

  async function save(mode: "draft" | "submit") {
    if (savingLock.current || createdId) return;
    const validation = validateAssessment(
      {
        title: draft.title,
        classId: draft.classId,
        subject: draft.subject,
        durationMinutes: draft.durationMinutes,
        startAt: draft.startAt,
        endAt: draft.endAt,
        questions: draft.questions,
        academicYear: draft.academicYear,
        semester: draft.semester,
        maxTabViolations: draft.maxTabViolations,
      },
      mode,
      new Set(Object.keys(imageFiles)),
    );
    setIssues(validation.map((issue) => issue.message));
    if (validation.length > 0) {
      document
        .getElementById("assessment-errors")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (assessment && !canEditAssessment(assessment.status)) {
      setIssues(["Only draft or pending assessments can be edited."]);
      return;
    }
    {
      if (
        !assessment &&
        (!classes.some((c) => c._id === draft.classId) || !assignedSubjects.includes(draft.subject))
      ) {
        setIssues(["Choose your assigned class and subject."]);
        return;
      }
      savingLock.current = true;
      setBusy(mode);
      try {
        const questions = await uploadAttachedImages(
          draft.questions,
          imageFiles,
          imageCache.current,
          (done, total) => setStage(`Uploading images (${done}/${total})…`),
        );
        setDraft((current) => ({ ...current, questions }));
        setStage("Saving assessment…");
        const payload = assessmentCreationPayload({ ...draft, questions });
        const paper = assessment
          ? (await updating.mutateAsync(payload), assessment)
          : await creation.mutateAsync(payload);
        if (!assessment) setCreatedId(paper.id);
        await queryClient.invalidateQueries({
          queryKey: ["assessment", auth?.user.schoolId, auth?.user.id, paper.id],
        });
        await queryClient.invalidateQueries({
          queryKey: ["assessments", auth?.user.schoolId, auth?.user.id],
        });
        if (mode === "submit") {
          setStage("Submitting for approval…");
          try {
            await submitAssessment(paper.id);
            await Promise.all([
              queryClient.invalidateQueries({
                queryKey: ["assessment", auth?.user.schoolId, auth?.user.id, paper.id],
              }),
              queryClient.invalidateQueries({
                queryKey: ["assessments", auth?.user.schoolId, auth?.user.id],
              }),
            ]);
            toast.success("Assessment submitted for approval");
          } catch (error) {
            const message =
              typeof error === "object" &&
              error !== null &&
              "message" in error &&
              typeof error.message === "string"
                ? error.message
                : "Submission failed.";
            toast.error(`Draft saved. ${message} Retry submission from assessment details.`);
          }
        } else toast.success(assessment ? "Assessment changes saved" : "Draft assessment saved");
        onSaved?.(paper.id);
      } catch (error) {
        const message =
          typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof error.message === "string"
            ? error.message
            : "The image upload or assessment save failed. Please try again.";
        setIssues([message]);
        toast.error(message);
      } finally {
        savingLock.current = false;
        setBusy("");
        setStage("");
      }
      return;
    }
  }

  if (!hydrated) return <p role="status">Loading question builder…</p>;
  if (!classes.length)
    return (
      <Panel title="No class assigned">
        <p className="text-sm text-muted-foreground">
          Question setting is available when the school assigns you a class.
        </p>
      </Panel>
    );

  return (
    <fieldset disabled={!!busy || !!createdId} className="min-w-0 space-y-6">
      {issues.length > 0 && (
        <div
          id="assessment-errors"
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 p-4"
        >
          <p className="font-medium text-destructive">
            Please fix {issues.length} issue{issues.length === 1 ? "" : "s"}
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-destructive">
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
      <Panel title="Assessment details">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label htmlFor="assessment-title">Title</Label>
            <Input
              id="assessment-title"
              value={draft.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="e.g. First CA Test — Algebraic Expressions"
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Assessment type</Label>
            <Select value={draft.type} onValueChange={(v) => update("type", v as AssessmentType)}>
              <SelectTrigger aria-label="Assessment type" className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ca">CA test</SelectItem>
                <SelectItem value="exam">Examination</SelectItem>
                <SelectItem value="mock">Mock test</SelectItem>
                <SelectItem value="practice">Practice</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Class</Label>
            <Select
              value={draft.classId}
              onValueChange={(classId) =>
                setDraft((d) => ({
                  ...d,
                  classId,
                  subject: assignedSubjects[0] ?? "",
                }))
              }
            >
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    {c.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Subject</Label>
            <Select value={draft.subject} onValueChange={(v) => update("subject", v)}>
              <SelectTrigger aria-label="Subject" className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Input
              id="duration"
              type="number"
              min={5}
              max={240}
              value={draft.durationMinutes}
              onChange={(e) => update("durationMinutes", Number(e.target.value))}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="start-at">Starts</Label>
            <Input
              id="start-at"
              type="datetime-local"
              value={draft.startAt}
              onChange={(e) => update("startAt", e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="end-at">Ends</Label>
            <Input
              id="end-at"
              type="datetime-local"
              value={draft.endAt}
              onChange={(e) => update("endAt", e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="academic-year">Academic year</Label>
            <Input
              id="academic-year"
              value={draft.academicYear}
              onChange={(e) => update("academicYear", e.target.value)}
              placeholder="YYYY/YYYY"
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="semester">Semester</Label>
            <select
              id="semester"
              value={draft.semester}
              onChange={(e) => update("semester", Number(e.target.value) as 1 | 2)}
              className="mt-1.5 h-9 w-full rounded-md border bg-card px-3 text-sm"
            >
              <option value={1}>Semester 1</option>
              <option value={2}>Semester 2</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="instructions">Student instructions</Label>
            <Textarea
              id="instructions"
              rows={3}
              value={draft.instructions}
              onChange={(e) => update("instructions", e.target.value)}
              placeholder="Explain what students should do, materials allowed and how to answer."
              className="mt-1.5"
            />
          </div>
        </div>
      </Panel>

      <Panel title="Result release settings">
        <div className="mb-4">
          <Label htmlFor="tab-limit">Maximum tab violations</Label>
          <Input
            id="tab-limit"
            type="number"
            min={1}
            value={draft.maxTabViolations}
            onChange={(e) => update("maxTabViolations", Number(e.target.value))}
            className="mt-1.5 max-w-40"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Stored for the assessment. This teacher demo does not run student exam monitoring.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <button
            type="button"
            onClick={() => update("resultMode", "auto")}
            aria-pressed={draft.resultMode === "auto"}
            className={`rounded-xl border p-4 text-left transition-colors ${draft.resultMode === "auto" ? "border-highlight bg-secondary" : "hover:bg-muted"}`}
          >
            <span className="font-semibold">Automatic results</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Students see their score immediately after submitting.
            </span>
          </button>
          <button
            type="button"
            onClick={() => update("resultMode", "manual")}
            aria-pressed={draft.resultMode === "manual"}
            className={`rounded-xl border p-4 text-left transition-colors ${draft.resultMode === "manual" ? "border-highlight bg-secondary" : "hover:bg-muted"}`}
          >
            <span className="font-semibold">Manual result release</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Scores stay hidden until you review and release them.
            </span>
          </button>
        </div>
        <label className="mt-5 flex items-center justify-between gap-4 rounded-xl bg-muted p-4">
          <span>
            <span className="block text-sm font-medium">Shuffle questions</span>
            <span className="text-xs text-muted-foreground">
              Show questions in a different order to each student.
            </span>
          </span>
          <Switch
            checked={draft.shuffleQuestions}
            onCheckedChange={(v) => update("shuffleQuestions", v)}
          />
        </label>
      </Panel>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">Questions</h2>
            <p className="text-sm text-muted-foreground">
              {draft.questions.length} questions · {marks} total marks · {readyCount} ready
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <AIQuestionAssistant
              subjects={subjects}
              subject={draft.subject}
              token={auth?.token ?? ""}
              disabled={!!busy || !!createdId}
              onSubjectChange={(subject) => update("subject", subject)}
              onAccept={acceptAIDraft}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setBatchError("");
                setBatchOpen(true);
              }}
            >
              <Plus />
              Batch add
            </Button>
            <Button
              type="button"
              onClick={() => {
                setActive(draft.questions.length);
                update("questions", [...draft.questions, createQuestion(newId("q"))]);
              }}
            >
              <Plus />
              Add question
            </Button>
          </div>
        </div>
        <div className="grid items-start gap-4 xl:grid-cols-[250px_minmax(0,1fr)]">
          <Panel title="Question navigator">
            <p className="mb-3 text-xs text-muted-foreground">
              Choose a number to edit. Green means ready; outlined means incomplete.
            </p>
            <div className="grid grid-cols-6 gap-2 xl:grid-cols-5">
              {draft.questions.map((q, i) => (
                <button
                  key={q.id}
                  type="button"
                  aria-label={`Go to question ${i + 1}`}
                  aria-current={active === i ? "step" : undefined}
                  onClick={() => setActive(i)}
                  className={`h-9 rounded-lg border text-sm font-semibold ${active === i ? "border-primary bg-primary text-primary-foreground ring-2 ring-highlight" : questionIssues(q, !!imageFiles[q.id]).length === 0 ? "border-success/30 bg-success/10 text-success" : "bg-card text-muted-foreground"}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-success">
              <CheckCircle2 className="size-4" />
              {readyCount} of {draft.questions.length} ready
            </p>
          </Panel>
          <div className="min-w-0 space-y-3">
            {draft.questions.slice(active, active + 1).map((question) => {
              const index = active;
              return (
                <Panel key={question.id}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="font-display text-lg font-semibold">Question {index + 1}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        value={question.type}
                        onValueChange={(v) => changeQuestionType(question, v as QuestionType)}
                      >
                        <SelectTrigger aria-label="Question type" className="w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(TYPE_LABEL).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Label htmlFor={`marks-${question.id}`} className="sr-only">
                        Marks
                      </Label>
                      <Input
                        id={`marks-${question.id}`}
                        aria-label={`Marks for question ${index + 1}`}
                        type="number"
                        min={1}
                        value={question.marks}
                        onChange={(e) =>
                          updateQuestion(question.id, { marks: Number(e.target.value) })
                        }
                        className="w-20"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Duplicate question ${index + 1}`}
                        onClick={() => {
                          const copy = { ...structuredClone(question), id: newId("q") };
                          const at = draft.questions.findIndex((q) => q.id === question.id);
                          update("questions", [
                            ...draft.questions.slice(0, at + 1),
                            copy,
                            ...draft.questions.slice(at + 1),
                          ]);
                          const attached = imageFiles[question.id];
                          if (attached)
                            setImageFiles((current) => ({ ...current, [copy.id]: attached }));
                          setActive(at + 1);
                        }}
                      >
                        <Copy />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete question ${index + 1}`}
                        disabled={draft.questions.length === 1}
                        onClick={() => {
                          update(
                            "questions",
                            draft.questions.filter((q) => q.id !== question.id),
                          );
                          clearAttachment(question.id);
                          setActive(Math.max(0, active - 1));
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                  <div className="mt-4">
                    <Label htmlFor={`section-${question.id}`}>Section title (optional)</Label>
                    <Input
                      id={`section-${question.id}`}
                      value={question.sectionTitle ?? ""}
                      onChange={(e) =>
                        updateQuestion(question.id, { sectionTitle: e.target.value })
                      }
                      placeholder="e.g. Section A — Comprehension"
                      className="mt-1.5"
                    />
                  </div>
                  <div className="mt-4">
                    <Label htmlFor={`question-${question.id}`}>Question text</Label>
                    <Textarea
                      id={`question-${question.id}`}
                      rows={2}
                      value={question.text}
                      onChange={(e) => updateQuestion(question.id, { text: e.target.value })}
                      className="mt-1.5"
                    />
                  </div>
                  {(question.type === "mcq" || question.type === "true_false") && (
                    <div className="mt-4">
                      <Label>Options — select the correct answer</Label>
                      <div className="mt-2 space-y-2">
                        {question.options.map((option, optionIndex) => (
                          <div key={optionIndex} className="flex items-center gap-3">
                            <input
                              type="radio"
                              name={`correct-${question.id}`}
                              aria-label={`Option ${optionIndex + 1} is correct`}
                              checked={question.correctIndex === optionIndex}
                              onChange={() =>
                                updateQuestion(question.id, { correctIndex: optionIndex })
                              }
                              className="size-4 accent-primary"
                            />
                            {question.type === "true_false" ? (
                              <span className="w-full rounded-md border bg-muted px-3 py-2 text-sm">
                                {option}
                              </span>
                            ) : (
                              <Input
                                aria-label={`Option ${optionIndex + 1}`}
                                value={option}
                                onChange={(e) =>
                                  updateQuestion(question.id, {
                                    options: question.options.map((o, i) =>
                                      i === optionIndex ? e.target.value : o,
                                    ),
                                  })
                                }
                                placeholder={`Option ${optionIndex + 1}`}
                              />
                            )}
                            {question.type === "mcq" && question.options.length > 2 && (
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label={`Remove option ${optionIndex + 1}`}
                                onClick={() => {
                                  const options = question.options.filter(
                                    (_, i) => i !== optionIndex,
                                  );
                                  updateQuestion(question.id, {
                                    options,
                                    correctIndex:
                                      question.correctIndex === optionIndex
                                        ? 0
                                        : question.correctIndex > optionIndex
                                          ? question.correctIndex - 1
                                          : question.correctIndex,
                                  });
                                }}
                              >
                                <Trash2 />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                      {question.type === "mcq" && question.options.length < 6 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="mt-2"
                          onClick={() =>
                            updateQuestion(question.id, { options: [...question.options, ""] })
                          }
                        >
                          <Plus />
                          Add option
                        </Button>
                      )}
                    </div>
                  )}
                  {question.type === "fill_in_the_gap" && (
                    <div className="mt-4">
                      <Label htmlFor="accepted-answers">Accepted answers (one per line)</Label>
                      <Textarea
                        id="accepted-answers"
                        value={(question.acceptedAnswers ?? []).join("\n")}
                        onChange={(e) =>
                          updateQuestion(question.id, {
                            acceptedAnswers: e.target.value.split("\n"),
                          })
                        }
                        className="mt-1.5"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        Any listed answer is accepted, ignoring letter case and surrounding spaces.
                      </p>
                    </div>
                  )}
                  <div className="mt-4">
                    <Label htmlFor="question-image">
                      Image URL{" "}
                      {question.type === "image_identification"
                        ? "(or attach below)"
                        : "(optional)"}
                    </Label>
                    <Input
                      id="question-image"
                      type="url"
                      value={question.imageUrl ?? ""}
                      placeholder="https://…"
                      onChange={(e) => {
                        clearAttachment(question.id);
                        updateQuestion(question.id, { imageUrl: e.target.value });
                      }}
                      className="mt-1.5"
                    />
                    <Label htmlFor={`attach-${question.id}`} className="mt-3 block">
                      Attach image
                    </Label>
                    <Input
                      id={`attach-${question.id}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="mt-1.5"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const issue = validateQuestionImage(file);
                        if (issue) {
                          setIssues([issue]);
                          e.target.value = "";
                          return;
                        }
                        setImageFiles((current) => ({ ...current, [question.id]: file }));
                        setIssues([]);
                      }}
                    />
                    <p className="mt-2 text-xs text-muted-foreground">
                      JPEG, PNG, WebP or GIF · Up to 10 MB. Attached images upload to Cloudinary
                      when you save or submit; their public URLs are sent with the paper.
                    </p>
                    {imageFiles[question.id] ? (
                      <>
                        <p className="mt-2 break-all text-sm">
                          Attached: {imageFiles[question.id]?.name}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => clearAttachment(question.id)}
                        >
                          Remove attached image
                        </Button>
                        <AttachedImage file={imageFiles[question.id]!} />
                      </>
                    ) : (
                      <QuestionImage url={question.imageUrl} />
                    )}
                  </div>
                  {question.type === "image_identification" && (
                    <div className="mt-4">
                      <Label htmlFor="identification-answer">Identification answer</Label>
                      <Input
                        id="identification-answer"
                        value={question.identificationAnswer ?? ""}
                        onChange={(e) =>
                          updateQuestion(question.id, { identificationAnswer: e.target.value })
                        }
                        className="mt-1.5"
                      />
                    </div>
                  )}
                  {(question.type === "short" || question.type === "theory") && (
                    <div className="mt-4">
                      <Label htmlFor={`answer-${question.id}`}>
                        {question.type === "short"
                          ? "Correct answer (exact match, not case-sensitive)"
                          : "Model answer / marking guide"}
                      </Label>
                      <Textarea
                        id={`answer-${question.id}`}
                        rows={question.type === "theory" ? 3 : 1}
                        value={question.answerText}
                        onChange={(e) =>
                          updateQuestion(question.id, { answerText: e.target.value })
                        }
                        className="mt-1.5"
                      />
                    </div>
                  )}
                </Panel>
              );
            })}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={active === 0}
                  onClick={() => {
                    update("questions", moveQuestion(draft.questions, active, -1));
                    setActive(active - 1);
                  }}
                >
                  <ArrowUp />
                  Move earlier
                </Button>
                <Button
                  variant="outline"
                  disabled={active === draft.questions.length - 1}
                  onClick={() => {
                    update("questions", moveQuestion(draft.questions, active, 1));
                    setActive(active + 1);
                  }}
                >
                  <ArrowDown />
                  Move later
                </Button>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  disabled={active === 0}
                  onClick={() => setActive(active - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="ghost"
                  disabled={active === draft.questions.length - 1}
                  onClick={() => setActive(active + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={batchOpen} onOpenChange={setBatchOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Batch add questions</DialogTitle>
            <DialogDescription>
              Add blank questions to this subject paper, then fill them using the navigator.
            </DialogDescription>
          </DialogHeader>
          <Label htmlFor="batch-count">Number of questions to add</Label>
          <Input
            id="batch-count"
            type="number"
            min={1}
            max={100}
            value={batchCount}
            onChange={(e) => setBatchCount(Number(e.target.value))}
          />
          <Label htmlFor="batch-marks">Marks per question</Label>
          <Input
            id="batch-marks"
            type="number"
            min={1}
            value={batchMarks}
            onChange={(e) => setBatchMarks(Number(e.target.value))}
          />
          <Label htmlFor="batch-section">Section title for this batch (optional)</Label>
          <Input
            id="batch-section"
            value={batchSection}
            onChange={(e) => setBatchSection(e.target.value)}
          />
          {batchError && (
            <p role="alert" className="text-sm text-destructive">
              {batchError}
            </p>
          )}
          <Button onClick={addQuestions}>Add questions</Button>
        </DialogContent>
      </Dialog>
      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {busy ? (
            <span role="status">{stage || "Preparing assessment…"}</span>
          ) : (
            <>
              {draft.questions.length} questions · {marks} marks ·{" "}
              {draft.resultMode === "auto" ? "Automatic results" : "Manual release"}
            </>
          )}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          {onCancel && (
            <Button type="button" variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="outline">
                <Eye />
                Preview
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[85vh] sm:max-w-3xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{draft.title || "Untitled assessment"}</DialogTitle>
                <DialogDescription>
                  {data.classes.find((c) => c._id === draft.classId)?.displayName} · {draft.subject}{" "}
                  · {draft.durationMinutes} minutes · {marks} marks
                </DialogDescription>
              </DialogHeader>
              <p className="rounded-lg bg-muted p-3 text-sm">
                {draft.instructions || "No instructions added."}
              </p>
              <div className="space-y-5">
                {draft.questions.map((q, i) => (
                  <div key={q.id}>
                    {q.sectionTitle &&
                      (i === 0 || draft.questions[i - 1]?.sectionTitle !== q.sectionTitle) && (
                        <h3 className="mb-3 border-b pb-2 font-semibold">{q.sectionTitle}</h3>
                      )}
                    {imageFiles[q.id] ? (
                      <AttachedImage file={imageFiles[q.id]!} />
                    ) : (
                      <QuestionImage url={q.imageUrl} />
                    )}
                    <p className="font-medium">
                      {i + 1}. {q.text || "Question text not added"}{" "}
                      <span className="text-xs text-muted-foreground">({q.marks} marks)</span>
                    </p>
                    {q.options.length > 0 && (
                      <ul className="mt-2 space-y-1 pl-5 text-sm">
                        {q.options.map((o, oi) => (
                          <li key={oi}>
                            {String.fromCharCode(65 + oi)}. {o || "Empty option"}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>
          <Button
            type="button"
            variant="secondary"
            disabled={!!busy}
            onClick={() => void save("draft")}
          >
            {busy === "draft" ? <Loader2 className="animate-spin" /> : <Save />}
            {assessment ? "Save changes" : "Save draft"}
          </Button>
          <Button type="button" disabled={!!busy} onClick={() => void save("submit")}>
            {busy === "submit" ? <Loader2 className="animate-spin" /> : <Send />}Submit for approval
          </Button>
        </div>
      </div>
    </fieldset>
  );
}
