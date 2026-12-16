import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, Lock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Initials, PageHeader, Panel } from "@/components/portal/ui";
import { fmtDate } from "@/lib/dates";
import { getMe } from "../../api/auth.api";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "My profile · Classynk Teacher Portal" },
      {
        name: "description",
        content: "View your teacher profile.",
      },
      { property: "og:title", content: "My profile · Classynk Teacher Portal" },
      { property: "og:description", content: "My teacher profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

type ProfileData = {
  user: {
    id: string;
    email: string;
    role: string;
    status: string;
  };
  profile: {
    firstName: string;
    lastName: string;
    phone?: string;
    address?: string;
    gender?: string;
    employeeId?: string;
    subjects?: string[];
    qualification?: string;
    department?: string;
    currentClassId?: string;
    joinDate?: string;
    dateOfBirth?: string;
    profilePhoto?: string;
    emergencyContact?: {
      name?: string;
      relationship?: string;
      phone?: string;
    };
  };
};

function ProfilePage() {
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imageError, setImageError] = useState(false);

  async function fetchProfile() {
    try {
      setLoading(true);
      setError("");

      const response = await getMe();

      setProfileData(response);
      setImageError(false);
    } catch (err) {
      console.error("Profile fetch error:", err);
      setError("Unable to load your profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchProfile();
  }, []);

  const display = (value: unknown) =>
    value !== undefined && value !== null && value !== "" ? String(value) : "Not provided";

  if (loading) {
    return (
      <div>
        <PageHeader
          title="My profile"
          description="View your personal and employment information."
        />
        <Panel>
          <div className="flex min-h-52 flex-col items-center justify-center gap-3">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading your profile...</p>
          </div>
        </Panel>
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div>
        <PageHeader
          eyebrow="Account"
          title="My profile"
          description="View your personal and employment information."
        />
        <Panel>
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-destructive">
              {error || "Profile information unavailable."}
            </p>
            <Button variant="outline" onClick={fetchProfile}>
              <RefreshCw className="mr-2 size-4" />
              Try again
            </Button>
          </div>
        </Panel>
      </div>
    );
  }

  const { user, profile: t } = profileData;
  const fullName = `${t.firstName ?? ""} ${t.lastName ?? ""}`.trim();

  const locked = [
    ["Role", user.role],
    ["Full name", fullName],
    ["Employee ID", t.employeeId],
    ["Official email", user.email],
    ["Subjects", t.subjects?.join(", ")],
    ["Join date", t.joinDate ? fmtDate(t.joinDate) : null],
    ["Department", t.department],
    ["Qualification", t.qualification],
    ["Gender", t.gender],
    ["Date of birth", t.dateOfBirth ? fmtDate(t.dateOfBirth) : null],
  ];

  const personal = [
    ["Phone number", t.phone],
    ["Home address", t.address],
    ["Emergency contact", t.emergencyContact?.name],
    ["Emergency relationship", t.emergencyContact?.relationship],
    ["Emergency phone", t.emergencyContact?.phone],
  ];

  return (
    <div>
      <PageHeader
        title="My profile"
        description="View your personal and employment information. Official records are managed by the school administration."
      />

      <div className="grid min-w-0 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Profile summary */}
        <Panel>
          <div className="flex flex-col items-center text-center">
            <div className="size-24 overflow-hidden rounded-full bg-muted sm:size-28">
              {t.profilePhoto && !imageError ? (
                <img
                  src={t.profilePhoto}
                  alt={`${fullName} profile`}
                  className="h-full w-full object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <Initials
                  name={fullName || "Teacher"}
                  className="flex h-full w-full items-center justify-center bg-primary text-2xl text-primary-foreground"
                />
              )}
            </div>

            <p className="mt-3 break-words font-display text-xl font-semibold">{fullName}</p>

            <p className="text-sm text-muted-foreground">{display(t.department)}</p>
          </div>

          <dl className="mt-6 space-y-3 text-sm">
            {locked.map(([k, v]) => (
              <div
                key={k}
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-2 border-b pb-2 last:border-0"
              >
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="min-w-0 break-words text-right font-medium">{display(v)}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        {/* Personal information */}
        <div className="min-w-0">
          <Panel title="Personal information">
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {personal.map(([k, v]) => (
                <div key={k} className="min-w-0 border-b pb-3">
                  <dt className="text-sm text-muted-foreground">{k}</dt>
                  <dd className="mt-1 break-words text-sm font-medium">{display(v)}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <div>
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
              These details can only be changed by the school administrator.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
