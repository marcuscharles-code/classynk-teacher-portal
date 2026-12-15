import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FieldError } from "@/components/portal/ui";
import { newId, usePortal } from "@/lib/portal-store";

export function AssignmentForm({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; onSaved?: (id: string) => void }) {
  const { data, mutate } = usePortal();
  const firstClass = data.classes[0]?._id ?? "";
  const [title, setTitle] = useState("");
  const [classId, setClassId] = useState(firstClass);
  const [subject, setSubject] = useState(data.assignments.find((a) => a.classId === firstClass)?.subject ?? "");
  const [instructions, setInstructions] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [maxScore, setMaxScore] = useState(20);
  const [allowLate, setAllowLate] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const subjects = data.assignments.filter((a) => a.classId === classId).map((a) => a.subject);

  async function save() {
    if (title.trim().length < 3) { setError("Enter an assignment title of at least 3 characters."); return; }
    if (!classId || !subject) { setError("Choose an assigned class and subject."); return; }
    if (instructions.trim().length < 10) { setError("Instructions must be at least 10 characters."); return; }
    if (!dueAt || new Date(dueAt) <= new Date()) { setError("Choose a deadline in the future."); return; }
    if (!Number.isFinite(maxScore) || maxScore < 1 || maxScore > 100) { setError("Maximum score must be between 1 and 100."); return; }
    setSaving(true); setError("");
    const id = newId("hw");
    const ok = await mutate((d) => ({ ...d, homework: [{ id, title: title.trim(), classId, subject, instructions: instructions.trim(), dueAt: new Date(dueAt).toISOString(), maxScore, allowLate, status: "open" as const, createdAt: new Date().toISOString(), submissions: [] }, ...d.homework] }), { success: "Assignment created and shared with the class" });
    setSaving(false);
    if (ok) { setTitle(""); setInstructions(""); setDueAt(""); onOpenChange(false); onSaved?.(id); }
  }

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>Create an assignment</DialogTitle><DialogDescription>Share instructions and a deadline with one of your assigned classes.</DialogDescription></DialogHeader><div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><Label htmlFor="assignment-title">Title</Label><Input id="assignment-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Factorisation practice" className="mt-1.5" /></div><div><Label>Class</Label><Select value={classId} onValueChange={(id) => { setClassId(id); setSubject(data.assignments.find((a) => a.classId === id)?.subject ?? ""); }}><SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger><SelectContent>{data.classes.map((c) => <SelectItem key={c._id} value={c._id}>{c.displayName}</SelectItem>)}</SelectContent></Select></div><div><Label>Subject</Label><Select value={subject} onValueChange={setSubject}><SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger><SelectContent>{subjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div><div><Label htmlFor="assignment-due">Deadline</Label><Input id="assignment-due" type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className="mt-1.5" /></div><div><Label htmlFor="assignment-score">Maximum score</Label><Input id="assignment-score" type="number" min={1} max={100} value={maxScore} onChange={(e) => setMaxScore(Number(e.target.value))} className="mt-1.5" /></div><div className="sm:col-span-2"><Label htmlFor="assignment-instructions">Instructions</Label><Textarea id="assignment-instructions" rows={5} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Describe the task, expected format and any learning materials." className="mt-1.5" /></div><label className="flex items-center justify-between rounded-xl bg-muted p-4 sm:col-span-2"><span><span className="block text-sm font-medium">Allow late submissions</span><span className="text-xs text-muted-foreground">Students can still submit after the deadline.</span></span><Switch checked={allowLate} onCheckedChange={setAllowLate} /></label></div><FieldError message={error} /><DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={save} disabled={saving}>{saving && <Loader2 className="animate-spin" />}Create assignment</Button></DialogFooter></DialogContent></Dialog>;
}
