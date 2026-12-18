import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileQuestion,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState, PageHeader, Panel, StatCard, StatusBadge } from "@/components/portal/ui";
import { fmtDateTime } from "@/lib/dates";
import { getAssessments } from "../../api/assessments.api";
import { usePortal } from "@/lib/portal-store";

export const Route = createFileRoute("/assessments/")({
  head: () => ({
    meta: [
      { title: "CBT tests & exams · Classynk Teacher Portal" },
      {
        name: "description",
        content:
          "Create, schedule, approve and review CBT tests, examinations and mock assessments.",
      },
      { property: "og:title", content: "CBT tests & exams · Classynk Teacher Portal" },
      {
        property: "og:description",
        content:
          "Create, schedule, approve and review CBT tests, examinations and mock assessments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssessmentsPage,
});

function AssessmentsPage() {
  const { auth } = usePortal();
  const assessmentsQuery = useQuery({
    queryKey: ["assessments", auth?.user.schoolId, auth?.user.id],
    queryFn: getAssessments,
    retry: false,
  });
  const assessments = useMemo(() => assessmentsQuery.data ?? [], [assessmentsQuery.data]);
  const classes = useMemo(() => {
    const byId = new Map<string, string>();
    for (const a of assessments) byId.set(a.classId, a.className || a.classId);
    return [...byId].map(([id, name]) => ({ id, name }));
  }, [assessments]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [classId, setClassId] = useState("all");
  const filtered = assessments.filter(
    (a) =>
      (status === "all" || a.status === status) &&
      (classId === "all" || a.classId === classId) &&
      `${a.title} ${a.subject}`.toLowerCase().includes(query.toLowerCase()),
  );
  const reviewCount = assessments.filter((a) => a.submissions.some((s) => !s.reviewed)).length;
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment"
        title="CBT tests & exams"
        description="Build question papers, schedule assessments, review submissions and control result release."
        actions={
          <Button asChild>
            <Link to="/assessments/new">
              <Plus />
              Create assessment
            </Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="All assessments"
          value={assessmentsQuery.isSuccess ? assessments.length : "—"}
          hint="CA, exams and mocks"
          icon={FileQuestion}
        />
        <StatCard
          label="Awaiting approval"
          value={assessmentsQuery.isSuccess ? assessments.filter((a) => a.status === "pending").length : "—"}
          hint="Submitted to Academic Office"
          icon={Send}
        />
        <StatCard
          label="Ready to publish"
          value={assessmentsQuery.isSuccess ? assessments.filter((a) => a.status === "approved").length : "—"}
          hint="Approved assessments"
          icon={CheckCircle2}
        />
        <StatCard
          label="Submissions to review"
          value={assessmentsQuery.isSuccess ? reviewCount : "—"}
          hint="Assessments need attention"
          icon={Clock}
          tone="accent"
        />
      </div>
      <Panel>
        <div className="mb-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_190px_190px]">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Search assessments"
              placeholder="Search title or subject"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {["draft", "pending", "approved", "published", "closed"].map((s) => (
                <SelectItem key={s} value={s} className="capitalize">
                  {s === "pending" ? "Awaiting approval" : s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={classId} onValueChange={setClassId}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All classes</SelectItem>
              {classes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {assessmentsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
          >
            <Loader2 className="size-4 animate-spin" />
            Loading assessments…
          </div>
        ) : assessmentsQuery.isError ? (
          <EmptyState
            icon={AlertCircle}
            title="Assessments could not be loaded"
            description={
              (assessmentsQuery.error as { message?: string } | null)?.message ||
              "Please check your connection and try again."
            }
            action={
              <Button
                variant="outline"
                onClick={() => void assessmentsQuery.refetch()}
                disabled={assessmentsQuery.isFetching}
              >
                <RefreshCw className={assessmentsQuery.isFetching ? "animate-spin" : undefined} />
                Try again
              </Button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileQuestion}
            title="No assessments found"
            description="Change your filters or create a new assessment."
            action={
              <Button asChild>
                <Link to="/assessments/new">
                  <Plus />
                  Create assessment
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Assessment</TableHead>
                  <TableHead>Class & subject</TableHead>
                  <TableHead>Schedule</TableHead>
                  <TableHead className="text-right">Questions</TableHead>
                  <TableHead className="text-right">Submissions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="min-w-60">
                      <Link
                        to="/assessments/$assessmentId"
                        params={{ assessmentId: a.id }}
                        className="font-medium hover:underline"
                      >
                        {a.title}
                      </Link>
                      <p className="mt-1 text-xs uppercase text-muted-foreground">
                        {a.type} · {a.totalMarks} marks ·{" "}
                        {a.resultMode === "auto" ? "Automatic results" : "Manual release"}
                      </p>
                    </TableCell>
                    <TableCell>
                      {a.className || a.classId}
                      <p className="text-xs text-muted-foreground">{a.subject}</p>
                    </TableCell>
                    <TableCell className="min-w-36 text-sm">
                      {a.startAt ? fmtDateTime(a.startAt) : "Not scheduled"}
                      <p className="text-xs text-muted-foreground">{a.durationMinutes} minutes</p>
                    </TableCell>
                    <TableCell className="text-right">{a.questionCount}</TableCell>
                    <TableCell className="text-right">
                      {a.submissions.length}
                      <p className="text-xs text-muted-foreground">of {a.enrolledCount}</p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={a.status} />
                      {a.resultsReleased && (
                        <p className="mt-1 text-xs text-success">Results released</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button asChild size="sm" variant="ghost">
                        <Link
                          to="/assessments/$assessmentId"
                          params={{ assessmentId: a.id }}
                          aria-label={`Open ${a.title}`}
                        >
                          Open
                          <ArrowRight />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>
    </div>
  );
}
