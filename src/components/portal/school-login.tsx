import { useState, type CSSProperties } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { ArrowRight, BookOpenCheck, CalendarCheck, Check, Eye, EyeOff, FileQuestion, Loader2, LockKeyhole, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/portal/ui";
import { LogoMark } from "@/components/portal/logo";
import { SchoolLogo } from "@/components/portal/school-logo";
import { authenticateTeacher, DEMO_TEACHER_PASSWORD } from "@/lib/auth";
import { usePortal } from "@/lib/portal-store";
import { DEFAULT_SCHOOL, type SchoolBrand } from "@/lib/schools";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your school email").email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

type LoginFields = z.infer<typeof loginSchema>;

function schoolTheme(school: SchoolBrand): CSSProperties {
  return {
    "--school-primary": school.colors.primary,
    "--school-primary-foreground": school.colors.primaryForeground,
    "--school-accent": school.colors.accent,
    "--school-soft": school.colors.soft,
    "--primary": school.colors.primary,
    "--primary-foreground": school.colors.primaryForeground,
    "--highlight": school.colors.accent,
    "--ring": school.colors.accent,
  } as CSSProperties;
}

export function SchoolNotFound({ slug }: { slug: string }) {
  return (
    <main
      className="flex min-h-screen items-center justify-center bg-background px-4 py-10"
      style={schoolTheme(DEFAULT_SCHOOL)}
    >
      <div className="w-full max-w-md rounded-3xl border bg-card p-8 text-center shadow-card">
        <SchoolLogo school={DEFAULT_SCHOOL} className="mx-auto h-24 w-20" />
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">School sign in</p>
        <h1 className="mt-2 text-3xl font-semibold">School not found</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          We could not find a school with the slug <span className="font-semibold text-foreground">{slug}</span>. Check the web address from your school.
        </p>
        <Button asChild className="mt-6 w-full" size="lg">
          <Link to="/$schoolSlug/login" params={{ schoolSlug: DEFAULT_SCHOOL.slug }}>
            Open demo school sign in <ArrowRight />
          </Link>
        </Button>
      </div>
    </main>
  );
}

export function SchoolLogin({ school }: { school: SchoolBrand }) {
  const { data, signIn } = usePortal();
  const navigate = useNavigate();
  const [fields, setFields] = useState<LoginFields>({ email: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof LoginFields, string>>>({});
  const [loginError, setLoginError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const theme = schoolTheme(school);

  function useDemoDetails() {
    setFields({ email: data.user.email, password: DEMO_TEACHER_PASSWORD });
    setErrors({});
    setLoginError("");
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const parsed = loginSchema.safeParse(fields);
    if (!parsed.success) {
      const nextErrors: Partial<Record<keyof LoginFields, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof LoginFields;
        nextErrors[key] ??= issue.message;
      }
      setErrors(nextErrors);
      setLoginError("");
      return;
    }

    setErrors({});
    setLoginError("");
    setSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 650));
      const result = authenticateTeacher(data, school.slug, parsed.data.email, parsed.data.password);
      if (!result.ok) {
        setLoginError(result.message);
        toast.error(result.message);
        return;
      }
      signIn();
      await navigate({ to: "/" });
    } catch {
      const message = "Sign in could not be completed. Please try again.";
      setLoginError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="min-h-screen bg-background lg:grid lg:grid-cols-[minmax(360px,0.9fr)_minmax(520px,1.1fr)]"
      style={theme}
    >
      <section className="relative hidden overflow-hidden bg-school-primary px-10 py-10 text-school-primary-foreground lg:flex lg:flex-col lg:justify-between xl:px-16 xl:py-12">
        <div className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full border-[56px] border-school-accent/10" />
        <div className="pointer-events-none absolute -bottom-44 -left-36 size-[30rem] rounded-full border-[72px] border-school-primary-foreground/5" />

        <div className="relative flex items-center gap-4">
          <div className="rounded-2xl bg-school-primary-foreground p-2 shadow-lg">
            <SchoolLogo school={school} className="h-20 w-[4.5rem]" />
          </div>
          <div className="min-w-0">
            <p className="max-w-sm font-display text-2xl font-semibold leading-tight">{school.name}</p>
            <p className="mt-2 text-xs font-medium uppercase tracking-[0.18em] text-school-accent">{school.motto}</p>
          </div>
        </div>

        <div className="relative max-w-lg py-14">
          <p className="inline-flex rounded-full border border-school-primary-foreground/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-school-accent">
            Teacher portal
          </p>
          <h2 className="mt-6 font-display text-4xl font-semibold leading-[1.12] xl:text-5xl">
            Your school day,<br />beautifully organised.
          </h2>
          <p className="mt-5 max-w-md text-base leading-7 text-school-primary-foreground/75">
            One calm workspace for your classes, attendance, assessments and students.
          </p>
          <div className="mt-9 grid gap-4 text-sm">
            {[
              { icon: CalendarCheck, text: "Mark and review your class attendance" },
              { icon: FileQuestion, text: "Build and manage CBT assessments" },
              { icon: BookOpenCheck, text: "Follow every student's progress" },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-school-primary-foreground/10 text-school-accent">
                  <item.icon className="size-4" />
                </span>
                <span className="text-school-primary-foreground/85">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-school-primary-foreground/60">
          <span>Powered by</span>
          <LogoMark className="size-5" />
          <span className="font-semibold text-school-primary-foreground">Classynk</span>
        </div>
      </section>

      <main className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-8 sm:py-12 lg:min-h-0">
        <div className="w-full max-w-md">
          <div className="mb-7 flex items-center gap-3 lg:hidden">
            <SchoolLogo school={school} className="h-16 w-14 shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-lg font-semibold leading-tight">{school.name}</p>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">{school.motto}</p>
            </div>
          </div>

          <div className="rounded-3xl border bg-card p-6 shadow-card sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Teacher sign in</p>
                <h1 className="mt-2 text-3xl font-semibold">Welcome back</h1>
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-school-soft text-school-primary">
                <LockKeyhole className="size-5" />
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Enter your school account details to continue to your teacher dashboard.
            </p>

            <div className="mt-6 rounded-2xl bg-school-soft/65 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-school-primary">Demo access</p>
                <button
                  type="button"
                  onClick={useDemoDetails}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-school-primary underline-offset-4 hover:underline"
                >
                  <Check className="size-3.5" /> Use demo details
                </button>
              </div>
              <p className="mt-2 break-all text-xs leading-5 text-school-primary/80">{data.user.email}</p>
              <p className="text-xs leading-5 text-school-primary/80">Password: {DEMO_TEACHER_PASSWORD}</p>
            </div>

            <form className="mt-6 space-y-5" onSubmit={onSubmit} noValidate>
              {loginError && (
                <div role="alert" className="rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  {loginError}
                </div>
              )}
              <div>
                <Label htmlFor="login-email">School email</Label>
                <div className="relative mt-2">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    placeholder="name@school.edu"
                    className="h-12 rounded-xl pl-10"
                    value={fields.email}
                    onChange={(event) => setFields((current) => ({ ...current, email: event.target.value }))}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "login-email-error" : undefined}
                    disabled={submitting}
                  />
                </div>
                <div id="login-email-error"><FieldError message={errors.email} /></div>
              </div>

              <div>
                <Label htmlFor="login-password">Password</Label>
                <div className="relative mt-2">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="h-12 rounded-xl pl-10 pr-12"
                    value={fields.password}
                    onChange={(event) => setFields((current) => ({ ...current, password: event.target.value }))}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? "login-password-error" : undefined}
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <div id="login-password-error"><FieldError message={errors.password} /></div>
              </div>

              <Button type="submit" size="lg" className="h-12 w-full rounded-xl" disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin" /> : <LockKeyhole />}
                {submitting ? "Signing in…" : "Sign in to dashboard"}
              </Button>
            </form>

            <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
              Trouble signing in? Contact your school administrator.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <LogoMark className="size-5" />
            <span>Classynk teacher portal · Demo sign-in</span>
          </div>
        </div>
      </main>
    </div>
  );
}
