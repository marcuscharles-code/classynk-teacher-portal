import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, Check, ImageIcon, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import {
  generateQuestionDraft,
  generateQuestionIllustration,
} from "@/lib/question-assistant.functions";
import {
  AI_QUESTION_TYPES,
  type AIQuestionDraft,
  type AIQuestionType,
  type QuestionDifficulty,
  type QuestionIllustrationRequest,
  type QuestionAssistantRequest,
} from "@/lib/question-assistant.schemas";
import { questionImageFileFromBase64, validateQuestionImage } from "@/lib/assessment-upload";
import type { AIQuestionAcceptMode } from "@/lib/question-assistant.utils";

interface AIPreviewQuestion extends AIQuestionDraft {
  illustration?: File;
  illustrationError?: string;
}

interface AIQuestionAssistantProps {
  subjects: string[];
  subject: string;
  token: string;
  disabled?: boolean;
  onSubjectChange: (subject: string) => void;
  onAccept: (questions: AIPreviewQuestion[], mode: AIQuestionAcceptMode) => void;
}

const TYPE_OPTIONS: { value: AIQuestionType; label: string; description: string }[] = [
  { value: "mcq", label: "Multiple choice", description: "Four answer options" },
  { value: "fill_in_the_gap", label: "Fill in the gap", description: "Accepted answer variants" },
  {
    value: "image_identification",
    label: "Image identification",
    description: "Includes an AI-made illustration",
  },
];

const TYPE_LABEL: Record<AIQuestionType, string> = {
  mcq: "Multiple choice",
  fill_in_the_gap: "Fill in the gap",
  image_identification: "Image identification",
};

function AIIllustrationPreview({ file, questionNumber }: { file: File; questionNumber: number }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const preview = URL.createObjectURL(file);
    setUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [file]);
  return url ? (
    <img
      src={url}
      alt={`AI-generated illustration for question ${questionNumber}`}
      width={640}
      height={640}
      loading="lazy"
      className="mt-3 aspect-square w-full max-w-sm rounded-xl border bg-background object-contain"
    />
  ) : null;
}

function withReference(message: string, requestId?: string): string {
  return requestId ? `${message} Reference: ${requestId}` : message;
}

export function AIQuestionAssistant({
  subjects,
  subject,
  token,
  disabled = false,
  onSubjectChange,
  onAccept,
}: AIQuestionAssistantProps) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("medium");
  const [types, setTypes] = useState<AIQuestionType[]>([...AI_QUESTION_TYPES]);
  const [prompt, setPrompt] = useState("");
  const [acceptMode, setAcceptMode] = useState<AIQuestionAcceptMode>("append");
  const [draftQuestions, setDraftQuestions] = useState<AIPreviewQuestion[]>([]);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [busy, setBusy] = useState(false);
  const generationLock = useRef(false);

  const generateDraft = useServerFn(generateQuestionDraft);
  const draftMutation = useMutation({
    mutationFn: (data: QuestionAssistantRequest) => generateDraft({ data }),
    retry: false,
  });
  const generateIllustration = useServerFn(generateQuestionIllustration);
  const imageMutation = useMutation({
    mutationFn: (data: QuestionIllustrationRequest) => generateIllustration({ data }),
    retry: false,
  });

  function toggleType(type: AIQuestionType) {
    setTypes((current) => {
      if (current.includes(type)) {
        return current.length === 1 ? current : current.filter((value) => value !== type);
      }
      return [...current, type];
    });
  }

  async function createDraft() {
    if (generationLock.current) return;
    setError("");
    setWarning("");
    if (!token) {
      setError("Your school sign-in is missing. Sign in again before using the AI assistant.");
      return;
    }
    if (!subjects.includes(subject)) {
      setError("Choose one of your assigned subjects before generating questions.");
      return;
    }
    if (!Number.isInteger(count) || count < 1 || count > 30) {
      setError("Choose between 1 and 30 questions.");
      return;
    }
    if (!types.length) {
      setError("Choose at least one question type.");
      return;
    }
    if (prompt.trim().length < 10) {
      setError("Add a topic or lesson note with at least 10 characters.");
      return;
    }

    generationLock.current = true;
    setBusy(true);
    setDraftQuestions([]);
    setStage("Drafting questions…");
    let working: AIPreviewQuestion[] = [];

    try {
      const request: QuestionAssistantRequest = {
        token,
        subject,
        count,
        difficulty,
        types,
        prompt: prompt.trim(),
      };
      const result = await draftMutation.mutateAsync(request);
      if (!result.ok) {
        const message = withReference(result.message, result.requestId);
        setError(message);
        toast.error(message);
        return;
      }

      working = result.questions.map((question) => ({ ...question }));
      setDraftQuestions(working);

      const imageQuestionIndexes = working.flatMap((question, index) =>
        question.type === "image_identification" ? [index] : [],
      );
      for (let imageIndex = 0; imageIndex < imageQuestionIndexes.length; imageIndex += 1) {
        const questionIndex = imageQuestionIndexes[imageIndex];
        if (questionIndex === undefined) continue;
        const question = working[questionIndex];
        if (!question) continue;

        setStage(`Generating illustration ${imageIndex + 1} of ${imageQuestionIndexes.length}…`);
        const imageResult = await imageMutation.mutateAsync({
          token,
          subject,
          question: question.text,
          imagePrompt: question.imagePrompt,
        });

        if (!imageResult.ok) {
          const failureMessage = withReference(imageResult.message, imageResult.requestId);
          working = working.map((item, index) => {
            if (index === questionIndex) return { ...item, illustrationError: failureMessage };
            if (
              item.type === "image_identification" &&
              imageQuestionIndexes.indexOf(index) > imageIndex &&
              !item.illustration
            ) {
              return {
                ...item,
                illustrationError:
                  "Illustration generation stopped after the previous image request. Attach an image after accepting.",
              };
            }
            return item;
          });
          setDraftQuestions(working);
          break;
        }

        try {
          const file = questionImageFileFromBase64(imageResult.imageBase64, questionIndex + 1);
          const issue = validateQuestionImage(file);
          working = working.map((item, index) =>
            index === questionIndex
              ? issue
                ? { ...item, illustrationError: issue }
                : { ...item, illustration: file }
              : item,
          );
        } catch {
          working = working.map((item, index) =>
            index === questionIndex
              ? { ...item, illustrationError: "This illustration could not be opened. Attach an image after accepting." }
              : item,
          );
        }
        setDraftQuestions(working);
      }

      const missingIllustrations = working.some(
        (question) => question.type === "image_identification" && !question.illustration,
      );
      setWarning(
        missingIllustrations
          ? "Questions are ready, but one or more illustrations need to be attached after accepting."
          : "Review every question and answer before adding this draft to your assessment.",
      );
      toast.success("AI question draft is ready to review");
    } catch {
      const message =
        "We could not confirm whether the AI finished. It may have used credits; check the preview before generating again.";
      setError(message);
      toast.error(message);
      if (working.length) {
        working = working.map((question) =>
          question.type === "image_identification" && !question.illustration
            ? {
                ...question,
                illustrationError:
                  "The image request did not confirm completion. Attach an image after accepting.",
              }
            : question,
        );
        setDraftQuestions(working);
      }
    } finally {
      generationLock.current = false;
      setBusy(false);
      setStage("");
    }
  }

  function acceptAll() {
    if (busy || !draftQuestions.length) return;
    onAccept(draftQuestions, acceptMode);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="secondary" disabled={disabled}>
          <Sparkles />
          Draft with AI
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-2xl">
            <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
              <Sparkles className="size-5" />
            </span>
            AI question assistant
          </DialogTitle>
          <DialogDescription>
            Choose the question settings, add lesson notes, then review the complete draft before
            accepting all questions.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 rounded-2xl border bg-card p-4 sm:grid-cols-2 sm:p-5">
          <div>
            <Label htmlFor="ai-question-subject">Subject</Label>
            <Select value={subject} onValueChange={onSubjectChange}>
              <SelectTrigger id="ai-question-subject" className="mt-1.5">
                <SelectValue placeholder="Choose a subject" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="ai-question-count">Number of questions</Label>
            <Input
              id="ai-question-count"
              type="number"
              min={1}
              max={30}
              step={1}
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
              className="mt-1.5"
              disabled={busy}
            />
            <p className="mt-1 text-xs text-muted-foreground">1–30 questions per draft.</p>
          </div>
          <div>
            <Label htmlFor="ai-question-difficulty">Difficulty</Label>
            <Select
              value={difficulty}
              onValueChange={(value) => setDifficulty(value as QuestionDifficulty)}
              disabled={busy}
            >
              <SelectTrigger id="ai-question-difficulty" className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Question types</Label>
            <div className="mt-2 grid gap-2 sm:grid-cols-3" role="group" aria-label="Question types">
              {TYPE_OPTIONS.map((option) => {
                const selected = types.includes(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    disabled={busy}
                    onClick={() => toggleType(option.value)}
                    className={`rounded-xl border p-3 text-left transition-colors disabled:opacity-60 ${selected ? "border-primary bg-secondary" : "bg-background hover:bg-muted"}`}
                  >
                    <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                      {option.label}
                      {selected && <Check className="size-4 shrink-0 text-primary" />}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Mixed is selected by default. Keep all three or choose any combination.
            </p>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="ai-question-prompt">Topic, prompt, or lesson notes</Label>
            <Textarea
              id="ai-question-prompt"
              rows={5}
              maxLength={5000}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Paste lesson notes or describe the topic and what students should know…"
              className="mt-1.5"
              disabled={busy}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {prompt.length.toLocaleString()} / 5,000 characters. Do not include student personal
              details.
            </p>
          </div>
        </div>

        <div className="flex gap-3 rounded-xl border border-highlight/40 bg-secondary/60 p-3 text-sm text-muted-foreground">
          <ImageIcon className="mt-0.5 size-4 shrink-0 text-primary" />
          <p>
            AI requests use workspace credits. Each image-identification question also requests one
            illustration and may take longer. Accepted illustrations upload to Cloudinary when you
            save the assessment.
          </p>
        </div>

        {error && (
          <div role="alert" className="flex gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {busy && (
          <p role="status" className="flex items-center gap-2 text-sm font-medium text-primary">
            <Loader2 className="size-4 animate-spin" />
            {stage || "Preparing the AI draft…"}
          </p>
        )}

        {!!draftQuestions.length && (
          <section aria-label="AI drafted question preview" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Ready for review
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold">
                  {draftQuestions.length} drafted questions
                </h3>
              </div>
              <p className="text-sm text-muted-foreground">
                {draftQuestions.reduce((sum, question) => sum + question.marks, 0)} total marks
              </p>
            </div>
            {warning && <p role="status" className="text-sm text-muted-foreground">{warning}</p>}
            <div className="space-y-3">
              {draftQuestions.map((question, index) => (
                <article key={`${index}-${question.type}`} className="rounded-2xl border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">Question {index + 1}</p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
                        {TYPE_LABEL[question.type]}
                      </span>
                      <span className="rounded-full bg-secondary px-2.5 py-1 text-primary">
                        {question.marks} marks
                      </span>
                    </div>
                  </div>
                  {question.sectionTitle && (
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {question.sectionTitle}
                    </p>
                  )}
                  <p className="mt-3 whitespace-pre-wrap text-sm font-medium">{question.text}</p>
                  {question.type === "mcq" && (
                    <ol className="mt-3 space-y-2">
                      {question.options.map((option, optionIndex) => (
                        <li
                          key={`${optionIndex}-${option}`}
                          className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${question.correctIndex === optionIndex ? "border-success/30 bg-success/10" : "bg-background"}`}
                        >
                          <span>
                            {String.fromCharCode(65 + optionIndex)}. {option}
                          </span>
                          {question.correctIndex === optionIndex && (
                            <span className="shrink-0 text-xs font-semibold text-success">Correct answer</span>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                  {question.type === "fill_in_the_gap" && (
                    <p className="mt-3 rounded-lg bg-muted p-3 text-sm">
                      <span className="font-semibold">Accepted answers: </span>
                      {question.acceptedAnswers.filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {question.type === "image_identification" && (
                    <>
                      {question.illustration ? (
                        <AIIllustrationPreview file={question.illustration} questionNumber={index + 1} />
                      ) : (
                        <div className="mt-3 flex min-h-28 items-center justify-center rounded-xl border border-dashed bg-muted/50 p-4 text-center text-sm text-muted-foreground">
                          <span>
                            <ImageIcon className="mx-auto mb-2 size-5" />
                            {question.illustrationError || "Creating illustration…"}
                          </span>
                        </div>
                      )}
                      <p className="mt-3 rounded-lg bg-muted p-3 text-sm">
                        <span className="font-semibold">Identification answer: </span>
                        {question.identificationAnswer}
                      </p>
                    </>
                  )}
                </article>
              ))}
            </div>

            <div className="rounded-2xl border bg-background p-4">
              <Label>How should these questions be added?</Label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2" role="group" aria-label="How to add questions">
                <button
                  type="button"
                  aria-pressed={acceptMode === "append"}
                  onClick={() => setAcceptMode("append")}
                  className={`rounded-xl border p-3 text-left ${acceptMode === "append" ? "border-primary bg-secondary" : "hover:bg-muted"}`}
                >
                  <span className="block text-sm font-semibold">Append to current questions</span>
                  <span className="mt-1 block text-xs text-muted-foreground">Recommended · keeps your existing questions</span>
                </button>
                <button
                  type="button"
                  aria-pressed={acceptMode === "replace"}
                  onClick={() => setAcceptMode("replace")}
                  className={`rounded-xl border p-3 text-left ${acceptMode === "replace" ? "border-primary bg-secondary" : "hover:bg-muted"}`}
                >
                  <span className="block text-sm font-semibold">Replace current questions</span>
                  <span className="mt-1 block text-xs text-muted-foreground">Remove the current question list</span>
                </button>
              </div>
            </div>
          </section>
        )}

        <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          {!!draftQuestions.length && (
            <Button type="button" variant="secondary" disabled={busy} onClick={acceptAll}>
              <Check />
              Accept all {draftQuestions.length} questions
            </Button>
          )}
          <Button type="button" disabled={busy || disabled} onClick={() => void createDraft()}>
            {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {draftQuestions.length ? "Generate new set" : "Generate questions"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}