import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePortal } from "@/lib/portal-store";
import { LogoMark } from "./logo";

export function SignedOut() {
  const { data, signIn } = usePortal();
  const t = data.teacher;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border bg-card p-8 text-center shadow-card">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-secondary">
          <LogoMark className="size-8" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-semibold text-foreground">You've been signed out</h1>
        <p className="mt-2 text-sm font-medium text-foreground">
          {t.firstName} {t.lastName} · {t.employeeId}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Your demo changes are still saved in this browser.
        </p>
        <Button className="mt-6 w-full" onClick={signIn}>
          <LogIn />Sign back in
        </Button>
      </div>
    </div>
  );
}
