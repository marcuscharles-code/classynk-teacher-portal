import { createFileRoute } from "@tanstack/react-router";
import { SchoolLogin, SchoolNotFound } from "@/components/portal/school-login";
import { getSchoolBySlug, loginUser } from "../../api/auth.api";

export const Route = createFileRoute("/$schoolSlug/login")({
  loader: async ({ params }) => {
    return await getSchoolBySlug(params.schoolSlug);
  },
  
  head: ({ loaderData }) => {
    const school = loaderData;

    const title = school
      ? `${school.schoolName} Teacher Sign In · Classynk`
      : "School Not Found · Classynk";

    const description = school
      ? `Sign in to the ${school.schoolName} teacher portal on Classynk.`
      : "The requested school sign-in page could not be found.";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },

  component: SchoolLoginPage,
});

function SchoolLoginPage() {
  const { schoolSlug } = Route.useParams();
  const school = Route.useLoaderData();

  if (!school) return <SchoolNotFound slug={schoolSlug} />;

  return <SchoolLogin school={school} />;
}
