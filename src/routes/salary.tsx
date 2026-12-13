import { createFileRoute } from "@tanstack/react-router";
import { Banknote, Briefcase, Lock, Megaphone, MinusCircle, PlusCircle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader, Panel, StatCard, StatusBadge } from "@/components/portal/ui";
import { usePortal } from "@/lib/portal-store";
import { fmtDate, naira } from "@/lib/dates";

export const Route = createFileRoute("/salary")({
  head: () => ({
    meta: [
      { title: "Salary & staff info · Classynk Teacher Portal" },
      { name: "description", content: "Read-only salary details, payment history and employment information." },
      { property: "og:title", content: "Salary & staff info · Classynk Teacher Portal" },
      { property: "og:description", content: "Read-only salary details, payment history and employment information." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SalaryPage,
});

function SalaryPage() {
  const { data } = usePortal();
  const s = data.salary; const e = data.employment;
  const allow = s.allowances.reduce((a, x) => a + x.amount, 0);
  const ded = s.deductions.reduce((a, x) => a + x.amount, 0);
  const gross = s.basic + allow;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Staff" title="Salary & staff information" description="Your pay and employment records as held by the Bursary and HR office."
        actions={<span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground"><Lock className="size-3.5" />Read-only</span>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Basic salary" value={naira(s.basic)} hint={s.payGrade} icon={Banknote} />
        <StatCard label="Allowances" value={naira(allow)} hint={`${s.allowances.length} items`} icon={PlusCircle} />
        <StatCard label="Deductions" value={naira(ded)} hint={`${s.deductions.length} items`} icon={MinusCircle} />
        <StatCard label="Net monthly pay" value={naira(gross - ded)} hint={`Gross ${naira(gross)}`} icon={Briefcase} tone="accent" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Allowances">
          <ul className="space-y-2 text-sm">{s.allowances.map((a) => <li key={a.name} className="flex justify-between"><span className="text-muted-foreground">{a.name}</span><span className="font-medium">{naira(a.amount)}</span></li>)}</ul>
          <p className="mt-3 flex justify-between border-t pt-3 text-sm font-semibold"><span>Total</span><span>{naira(allow)}</span></p>
        </Panel>
        <Panel title="Deductions">
          <ul className="space-y-2 text-sm">{s.deductions.map((a) => <li key={a.name} className="flex justify-between"><span className="text-muted-foreground">{a.name}</span><span className="font-medium">−{naira(a.amount)}</span></li>)}</ul>
          <p className="mt-3 flex justify-between border-t pt-3 text-sm font-semibold"><span>Total</span><span>−{naira(ded)}</span></p>
        </Panel>
        <Panel title="Employment">
          <dl className="space-y-2 text-sm">
            {[["Designation", e.designation], ["Type", e.employmentType], ["Date joined", fmtDate(e.dateJoined)], ["Years of service", String(e.yearsOfService)],
              ["Supervisor", e.supervisor], ["Pay grade", s.payGrade], ["Bank", `${s.bank} ${s.accountNo}`], ["Pension ID", e.pensionId], ["Tax ID", e.taxId]].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3"><dt className="text-muted-foreground">{k}</dt><dd className="truncate text-right font-medium">{v}</dd></div>
            ))}
          </dl>
        </Panel>
      </div>
      <Panel title="Payment history">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Month</TableHead><TableHead>Reference</TableHead><TableHead>Pay date</TableHead><TableHead className="text-right">Gross</TableHead><TableHead className="text-right">Deductions</TableHead><TableHead className="text-right">Net</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {s.payslips.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.month}</TableCell><TableCell className="text-muted-foreground">{p.reference}</TableCell>
                  <TableCell>{fmtDate(p.paidOn)}</TableCell><TableCell className="text-right">{naira(p.gross)}</TableCell>
                  <TableCell className="text-right">−{naira(p.deductions)}</TableCell><TableCell className="text-right font-semibold">{naira(p.net)}</TableCell>
                  <TableCell><StatusBadge status={p.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Panel>
      <Panel title="Important announcements">
        <ul className="space-y-3">
          {data.announcements.map((a) => (
            <li key={a.id} className="flex gap-3 rounded-xl border p-4">
              <Megaphone className="mt-0.5 size-4 shrink-0 text-highlight" />
              <div><p className="font-medium">{a.title}</p><p className="text-sm text-muted-foreground">{a.body}</p><p className="mt-1 text-xs text-muted-foreground">{a.from} · {fmtDate(a.at)}</p></div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
