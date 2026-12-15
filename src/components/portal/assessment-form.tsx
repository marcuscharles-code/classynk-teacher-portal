import { useState } from "react";
import { Copy, Eye, Loader2, Plus, Save, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FieldError, Panel } from "@/components/portal/ui";
import { fmtDateTime, toLocalInput } from "@/lib/dates";
import { totalMarks, validateAssessment } from "@/lib/grading";
import { newId, usePortal } from "@/lib/portal-store";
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
}

function blankQuestion(type: QuestionType = "mcq"): Question {
  return { id: newId("q"), type, text: "", options: type === "mcq" ? ["", "", "", ""] : type === "true_false" ? ["True", "False"] : [], correctIndex: type === "mcq" || type === "true_false" ? 0 : -1, answerText: "", marks: type === "theory" ? 10 : 2 };
}

const TYPE_LABEL: Record<QuestionType, string> = { mcq: "Multiple choice", true_false: "True / false", short: "Short answer", theory: "Theory / essay" };

export function AssessmentForm({ assessment, onCancel, onSaved }: AssessmentFormProps) {
  const { data, mutate } = usePortal();
  const initialClass = assessment?.classId ?? data.classes[0]?._id ?? "";
  const initialSubject = assessment?.subject ?? data.assignments.find((a) => a.classId === initialClass)?.subject ?? "";
  const [draft, setDraft] = useState<Draft>(() => assessment ? {
    title: assessment.title, type: assessment.type, classId: assessment.classId, subject: assessment.subject,
    instructions: assessment.instructions, durationMinutes: assessment.durationMinutes,
    startAt: toLocalInput(assessment.startAt), endAt: toLocalInput(assessment.endAt), resultMode: assessment.resultMode,
    shuffleQuestions: assessment.shuffleQuestions, questions: structuredClone(assessment.questions),
  } : {
    title: "", type: "ca", classId: initialClass, subject: initialSubject, instructions: "", durationMinutes: 30,
    startAt: "", endAt: "", resultMode: "auto", shuffleQuestions: false, questions: [blankQuestion()],
  });
  const [issues, setIssues] = useState<string[]>([]);
  const [busy, setBusy] = useState<"draft" | "submit" | "">("");
  const subjects = data.assignments.filter((a) => a.classId === draft.classId).map((a) => a.subject);
  const marks = totalMarks(draft.questions);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) { setDraft((current) => ({ ...current, [key]: value })); }
  function updateQuestion(id: string, patch: Partial<Question>) { update("questions", draft.questions.map((q) => q.id === id ? { ...q, ...patch } : q)); }
  function changeQuestionType(question: Question, type: QuestionType) {
    updateQuestion(question.id, {
      type,
      options: type === "mcq" ? question.type === "mcq" ? question.options : ["", "", "", ""] : type === "true_false" ? ["True", "False"] : [],
      correctIndex: type === "mcq" || type === "true_false" ? 0 : -1,
      answerText: "",
      marks: type === "theory" ? 10 : question.marks,
    });
  }

  async function save(mode: "draft" | "submit") {
    const validation = validateAssessment({
      title: draft.title, classId: draft.classId, subject: draft.subject, durationMinutes: draft.durationMinutes,
      startAt: draft.startAt ? new Date(draft.startAt).toISOString() : "", endAt: draft.endAt ? new Date(draft.endAt).toISOString() : "", questions: draft.questions,
    });
    setIssues(validation.map((issue) => issue.message));
    if (validation.length > 0) { document.getElementById("assessment-errors")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    setBusy(mode);
    const id = assessment?.id ?? newId("as");
    const next: Assessment = {
      id, title: draft.title.trim(), type: draft.type, classId: draft.classId, subject: draft.subject,
      instructions: draft.instructions.trim(), durationMinutes: draft.durationMinutes,
      startAt: new Date(draft.startAt).toISOString(), endAt: new Date(draft.endAt).toISOString(),
      status: mode === "submit" ? "pending" : assessment?.status ?? "draft",
      resultMode: draft.resultMode, resultsReleased: assessment?.resultsReleased ?? false,
      shuffleQuestions: draft.shuffleQuestions, questions: draft.questions,
      submissions: assessment?.submissions ?? [], updatedAt: new Date().toISOString(), reviewNote: assessment?.reviewNote ?? "",
    };
    const ok = await mutate((d) => ({ ...d, assessments: assessment ? d.assessments.map((a) => a.id === id ? next : a) : [next, ...d.assessments] }), {
      success: mode === "submit" ? "Assessment submitted for approval" : assessment ? "Assessment changes saved" : "Draft assessment saved",
    });
    setBusy("");
    if (ok) onSaved?.(id);
  }

  return (
    <div className="space-y-6">
      {issues.length > 0 && <div id="assessment-errors" role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4"><p className="font-medium text-destructive">Please fix {issues.length} issue{issues.length === 1 ? "" : "s"}</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-destructive">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul></div>}
      <Panel title="Assessment details">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2"><Label htmlFor="assessment-title">Title</Label><Input id="assessment-title" value={draft.title} onChange={(e) => update("title", e.target.value)} placeholder="e.g. First CA Test — Algebraic Expressions" className="mt-1.5" /></div>
          <div><Label>Assessment type</Label><Select value={draft.type} onValueChange={(v) => update("type", v as AssessmentType)}><SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ca">CA test</SelectItem><SelectItem value="exam">Examination</SelectItem><SelectItem value="mock">Mock test</SelectItem></SelectContent></Select></div>
          <div><Label>Class</Label><Select value={draft.classId} onValueChange={(classId) => setDraft((d) => ({ ...d, classId, subject: data.assignments.find((a) => a.classId === classId)?.subject ?? "" }))}><SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger><SelectContent>{data.classes.map((c) => <SelectItem key={c._id} value={c._id}>{c.displayName}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Subject</Label><Select value={draft.subject} onValueChange={(v) => update("subject", v)}><SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger><SelectContent>{subjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
          <div><Label htmlFor="duration">Duration (minutes)</Label><Input id="duration" type="number" min={5} max={240} value={draft.durationMinutes} onChange={(e) => update("durationMinutes", Number(e.target.value))} className="mt-1.5" /></div>
          <div><Label htmlFor="start-at">Starts</Label><Input id="start-at" type="datetime-local" value={draft.startAt} onChange={(e) => update("startAt", e.target.value)} className="mt-1.5" /></div>
          <div><Label htmlFor="end-at">Ends</Label><Input id="end-at" type="datetime-local" value={draft.endAt} onChange={(e) => update("endAt", e.target.value)} className="mt-1.5" /></div>
          <div className="md:col-span-2"><Label htmlFor="instructions">Student instructions</Label><Textarea id="instructions" rows={3} value={draft.instructions} onChange={(e) => update("instructions", e.target.value)} placeholder="Explain what students should do, materials allowed and how to answer." className="mt-1.5" /></div>
        </div>
      </Panel>

      <Panel title="Result release settings">
        <div className="grid gap-3 md:grid-cols-2">
          <button type="button" onClick={() => update("resultMode", "auto")} aria-pressed={draft.resultMode === "auto"} className={`rounded-xl border p-4 text-left transition-colors ${draft.resultMode === "auto" ? "border-highlight bg-secondary" : "hover:bg-muted"}`}><span className="font-semibold">Automatic results</span><span className="mt-1 block text-sm text-muted-foreground">Students see their score immediately after submitting.</span></button>
          <button type="button" onClick={() => update("resultMode", "manual")} aria-pressed={draft.resultMode === "manual"} className={`rounded-xl border p-4 text-left transition-colors ${draft.resultMode === "manual" ? "border-highlight bg-secondary" : "hover:bg-muted"}`}><span className="font-semibold">Manual result release</span><span className="mt-1 block text-sm text-muted-foreground">Scores stay hidden until you review and release them.</span></button>
        </div>
        <label className="mt-5 flex items-center justify-between gap-4 rounded-xl bg-muted p-4"><span><span className="block text-sm font-medium">Shuffle questions</span><span className="text-xs text-muted-foreground">Show questions in a different order to each student.</span></span><Switch checked={draft.shuffleQuestions} onCheckedChange={(v) => update("shuffleQuestions", v)} /></label>
      </Panel>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4"><div><h2 className="font-display text-xl font-semibold">Questions</h2><p className="text-sm text-muted-foreground">{draft.questions.length} question{draft.questions.length === 1 ? "" : "s"} · {marks} total marks</p></div><Button type="button" variant="outline" onClick={() => update("questions", [...draft.questions, blankQuestion()])}><Plus />Add question</Button></div>
        {draft.questions.map((question, index) => (
          <Panel key={question.id}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><span className="font-display text-lg font-semibold">Question {index + 1}</span><div className="flex flex-wrap items-center gap-2"><Select value={question.type} onValueChange={(v) => changeQuestionType(question, v as QuestionType)}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(TYPE_LABEL).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select><Label htmlFor={`marks-${question.id}`} className="sr-only">Marks</Label><Input id={`marks-${question.id}`} aria-label={`Marks for question ${index + 1}`} type="number" min={1} value={question.marks} onChange={(e) => updateQuestion(question.id, { marks: Number(e.target.value) })} className="w-20" /><Button type="button" size="icon" variant="ghost" aria-label={`Duplicate question ${index + 1}`} onClick={() => { const copy = { ...structuredClone(question), id: newId("q") }; const at = draft.questions.findIndex((q) => q.id === question.id); update("questions", [...draft.questions.slice(0, at + 1), copy, ...draft.questions.slice(at + 1)]); }}><Copy /></Button><Button type="button" size="icon" variant="ghost" aria-label={`Delete question ${index + 1}`} disabled={draft.questions.length === 1} onClick={() => update("questions", draft.questions.filter((q) => q.id !== question.id))}><Trash2 /></Button></div></div>
            <div className="mt-4"><Label htmlFor={`question-${question.id}`}>Question text</Label><Textarea id={`question-${question.id}`} rows={2} value={question.text} onChange={(e) => updateQuestion(question.id, { text: e.target.value })} className="mt-1.5" /></div>
            {(question.type === "mcq" || question.type === "true_false") && <div className="mt-4"><Label>Options — select the correct answer</Label><div className="mt-2 space-y-2">{question.options.map((option, optionIndex) => <div key={optionIndex} className="flex items-center gap-3"><input type="radio" name={`correct-${question.id}`} aria-label={`Option ${optionIndex + 1} is correct`} checked={question.correctIndex === optionIndex} onChange={() => updateQuestion(question.id, { correctIndex: optionIndex })} className="size-4 accent-primary" />{question.type === "true_false" ? <span className="w-full rounded-md border bg-muted px-3 py-2 text-sm">{option}</span> : <Input aria-label={`Option ${optionIndex + 1}`} value={option} onChange={(e) => updateQuestion(question.id, { options: question.options.map((o, i) => i === optionIndex ? e.target.value : o) })} placeholder={`Option ${optionIndex + 1}`} />}{question.type === "mcq" && question.options.length > 2 && <Button type="button" size="icon" variant="ghost" aria-label={`Remove option ${optionIndex + 1}`} onClick={() => { const options = question.options.filter((_, i) => i !== optionIndex); updateQuestion(question.id, { options, correctIndex: question.correctIndex === optionIndex ? 0 : question.correctIndex > optionIndex ? question.correctIndex - 1 : question.correctIndex }); }}><Trash2 /></Button>}</div>)}</div>{question.type === "mcq" && question.options.length < 6 && <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => updateQuestion(question.id, { options: [...question.options, ""] })}><Plus />Add option</Button>}</div>}
            {(question.type === "short" || question.type === "theory") && <div className="mt-4"><Label htmlFor={`answer-${question.id}`}>{question.type === "short" ? "Correct answer (exact match, not case-sensitive)" : "Model answer / marking guide"}</Label><Textarea id={`answer-${question.id}`} rows={question.type === "theory" ? 3 : 1} value={question.answerText} onChange={(e) => updateQuestion(question.id, { answerText: e.target.value })} className="mt-1.5" /></div>}
          </Panel>
        ))}
        <Button type="button" variant="outline" className="w-full border-dashed" onClick={() => update("questions", [...draft.questions, blankQuestion()])}><Plus />Add another question</Button>
      </div>

      <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">{draft.questions.length} questions · {marks} marks · {draft.resultMode === "auto" ? "Automatic results" : "Manual release"}</p>
        <div className="flex flex-wrap justify-end gap-2">
          {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
          <Dialog><DialogTrigger asChild><Button type="button" variant="outline"><Eye />Preview</Button></DialogTrigger><DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>{draft.title || "Untitled assessment"}</DialogTitle><DialogDescription>{data.classes.find((c) => c._id === draft.classId)?.displayName} · {draft.subject} · {draft.durationMinutes} minutes · {marks} marks</DialogDescription></DialogHeader><p className="rounded-lg bg-muted p-3 text-sm">{draft.instructions || "No instructions added."}</p><div className="space-y-5">{draft.questions.map((q, i) => <div key={q.id}><p className="font-medium">{i + 1}. {q.text || "Question text not added"} <span className="text-xs text-muted-foreground">({q.marks} marks)</span></p>{q.options.length > 0 && <ul className="mt-2 space-y-1 pl-5 text-sm">{q.options.map((o, oi) => <li key={oi}>{String.fromCharCode(65 + oi)}. {o || "Empty option"}</li>)}</ul>}</div>)}</div></DialogContent></Dialog>
          <Button type="button" variant="secondary" disabled={!!busy} onClick={() => void save("draft")}>{busy === "draft" ? <Loader2 className="animate-spin" /> : <Save />}{assessment ? "Save changes" : "Save draft"}</Button>
          <Button type="button" disabled={!!busy} onClick={() => void save("submit")}>{busy === "submit" ? <Loader2 className="animate-spin" /> : <Send />}Submit for approval</Button>
        </div>
      </div>
    </div>
  );
}
