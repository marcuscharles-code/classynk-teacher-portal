import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError, Initials, PageHeader, Panel } from "@/components/portal/ui";
import { usePortal } from "@/lib/portal-store";
import { fmtDate } from "@/lib/dates";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "My profile · Classynk Teacher Portal" },
      { name: "description", content: "View and update your teacher profile." },
      { property: "og:title", content: "My profile · Classynk Teacher Portal" },
      { property: "og:description", content: "View and update your teacher profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

const phone = z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number");
const schema = z.object({
  phone,
  address: z.string().trim().min(5, "Address is too short").max(200, "Keep it under 200 characters"),
  emergencyRelationship: z.string().trim().max(80, "Keep the relationship under 80 characters"),
  emergencyName: z.string().trim().min(2, "Enter a contact name").max(80),
  emergencyPhone: phone,
});
type Form = z.infer<typeof schema>;

function ProfilePage() {
  const { data, mutate } = usePortal();
  const t = data.teacher;
  const initial: Form = { phone: t.phone ?? "", address: t.address ?? "", emergencyRelationship: t.emergencyContact?.relationship ?? "", emergencyName: t.emergencyContact?.name ?? "", emergencyPhone: t.emergencyContact?.phone ?? "" };
  const [form, setForm] = useState<Form>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { setForm({ phone: t.phone ?? "", address: t.address ?? "", emergencyRelationship: t.emergencyContact?.relationship ?? "", emergencyName: t.emergencyContact?.name ?? "", emergencyPhone: t.emergencyContact?.phone ?? "" }); }, [t.phone, t.address, t.emergencyContact]);

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const errs: Partial<Record<keyof Form, string>> = {};
      for (const issue of parsed.error.issues) { const k = issue.path[0] as keyof Form; errs[k] ??= issue.message; }
      setErrors(errs); return;
    }
    setErrors({}); setSaving(true);
    await mutate((d) => ({ ...d, teacher: { ...d.teacher, phone: parsed.data.phone, address: parsed.data.address, emergencyContact: { name: parsed.data.emergencyName, phone: parsed.data.emergencyPhone, relationship: parsed.data.emergencyRelationship }, updatedAt: new Date().toISOString() } }), { success: "Profile updated" });
    setSaving(false);
  }

  const locked = [
    ["Role", "Class teacher"], ["Full name", `${t.firstName} ${t.lastName}`], ["Employee ID", t.employeeId], ["Official email", data.user.email],
    ["Subjects", t.subjects.join(", ")], ["Class", data.classes[0]?.displayName ?? "Not assigned"], ["Join date", fmtDate(t.joinDate)], ["Department", t.department ?? "Not provided"], ["Qualification", t.qualification], ["Gender", t.gender], ["Date of birth", t.dateOfBirth ? fmtDate(t.dateOfBirth) : "Not provided"],
  ];

  return (
    <div>
      <PageHeader eyebrow="Account" title="My profile" description="Keep your contact details current. Official records are managed by the school administration." />
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Panel>
          <div className="flex flex-col items-center text-center">
            <Initials name={`${t.firstName} ${t.lastName}`} className="size-20 bg-primary text-2xl text-primary-foreground" />
            <p className="mt-3 font-display text-xl font-semibold">{t.firstName} {t.lastName}</p>
            <p className="text-sm text-muted-foreground">{data.employment.designation} · {t.department}</p>
          </div>
          <dl className="mt-6 space-y-3 text-sm">
            {locked.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-b pb-2 last:border-0">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 flex items-start gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground"><Lock className="mt-0.5 size-3.5 shrink-0" />These details can only be changed by the school admin.</p>
        </Panel>

        <Panel title="Editable information">
          <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2" noValidate>
            <div>
              <Label htmlFor="phone">Phone number</Label>
              <Input id="phone" className="mt-1.5" value={form.phone} onChange={set("phone")} aria-invalid={!!errors.phone} />
              <FieldError message={errors.phone} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="address">Home address</Label>
              <Input id="address" className="mt-1.5" value={form.address} onChange={set("address")} aria-invalid={!!errors.address} />
              <FieldError message={errors.address} />
            </div>
            <div>
              <Label htmlFor="emergencyRelationship">Emergency contact relationship</Label>
              <Input id="emergencyRelationship" className="mt-1.5" value={form.emergencyRelationship} onChange={set("emergencyRelationship")} />
              <FieldError message={errors.emergencyRelationship} />
            </div>
            <div>
              <Label htmlFor="emergencyName">Emergency contact name</Label>
              <Input id="emergencyName" className="mt-1.5" value={form.emergencyName} onChange={set("emergencyName")} aria-invalid={!!errors.emergencyName} />
              <FieldError message={errors.emergencyName} />
            </div>
            <div>
              <Label htmlFor="emergencyPhone">Emergency contact phone</Label>
              <Input id="emergencyPhone" className="mt-1.5" value={form.emergencyPhone} onChange={set("emergencyPhone")} aria-invalid={!!errors.emergencyPhone} />
              <FieldError message={errors.emergencyPhone} />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="outline" disabled={!dirty || saving} onClick={() => { setForm(initial); setErrors({}); }}>Discard</Button>
              <Button type="submit" disabled={!dirty || saving}>{saving && <Loader2 className="animate-spin" />}Save changes</Button>
            </div>
          </form>
        </Panel>
      </div>
    </div>
  );
}
