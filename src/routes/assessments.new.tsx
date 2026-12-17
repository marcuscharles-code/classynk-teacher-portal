import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/portal/ui";
import { AssessmentForm } from "@/components/portal/assessment-form";

export const Route = createFileRoute("/assessments/new")({
  head: () => ({
    meta: [
      { title: "Create assessment · Classynk Teacher Portal" },
      {
        name: "description",
        content: "Build and schedule a new CBT test, examination or mock assessment.",
      },
      { property: "og:title", content: "Create assessment · Classynk Teacher Portal" },
      {
        property: "og:description",
        content: "Build and schedule a new CBT test, examination or mock assessment.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewAssessmentPage,
});

function NewAssessmentPage() {
  const navigate = useNavigate();
  return (
    <div>
      <Button asChild variant="ghost" className="-ml-3 mb-4">
        <Link to="/assessments">
          <ArrowLeft />
          All assessments
        </Link>
      </Button>
      <PageHeader
        eyebrow="Assessment builder"
        title="Create an assessment"
        description="Add questions, schedule the assessment and choose when students can see their results."
      />
      <AssessmentForm
        onSaved={(id) =>
          void navigate({ to: "/assessments/$assessmentId", params: { assessmentId: id } })
        }
      />
    </div>
  );
}
