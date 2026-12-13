import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: string; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-highlight">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = "default" }: { label: string; value: ReactNode; hint?: string; icon: LucideIcon; tone?: "default" | "accent" }) {
  return (
    <div className={cn("rounded-2xl border p-5 shadow-card", tone === "accent" ? "border-transparent bg-secondary" : "bg-card")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-3xl font-semibold text-foreground">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Icon className="size-5" /></span>
      </div>
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-card", className)}>
      {(title || action) && (
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          {title && <h2 className="truncate text-lg font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/50 px-6 py-12 text-center">
      <span className="mb-3 grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground"><Icon className="size-6" /></span>
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  pending: "bg-secondary text-secondary-foreground border-highlight/40",
  approved: "bg-success/15 text-success border-success/30",
  published: "bg-primary text-primary-foreground border-transparent",
  closed: "bg-muted text-muted-foreground border-border",
  open: "bg-success/15 text-success border-success/30",
  present: "bg-success/15 text-success border-success/30",
  absent: "bg-destructive/10 text-destructive border-destructive/30",
  late: "bg-secondary text-secondary-foreground border-highlight/40",
  excused: "bg-muted text-muted-foreground border-border",
  paid: "bg-success/15 text-success border-success/30",
  processing: "bg-secondary text-secondary-foreground border-highlight/40",
  graded: "bg-success/15 text-success border-success/30",
  ungraded: "bg-secondary text-secondary-foreground border-highlight/40",
};
const STATUS_LABEL: Record<string, string> = { pending: "Awaiting approval" };

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge variant="outline" className={cn("capitalize", STATUS_STYLES[status])}>{label ?? STATUS_LABEL[status] ?? status}</Badge>;
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const init = name.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return <span className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground", className)}>{init}</span>;
}

export function FieldError({ message }: { message?: string | undefined }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-destructive">{message}</p>;
}
