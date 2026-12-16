import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  CalendarCheck,
  ClipboardList,
  ChevronDown,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  LogOut,
  RotateCcw,
  User,
  Wallet,
  FileQuestion,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePortal } from "@/lib/portal-store";
import { fmtDateTime } from "@/lib/dates";
import { LogoMark } from "./logo";
import { Initials } from "./ui";

const NAV = [
  {
    group: "Overview",
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard },
      { to: "/profile", label: "My profile", icon: User },
      { to: "/salary", label: "Salary & staff info", icon: Wallet },
    ],
  },
  {
    group: "Teaching",
    items: [
      { to: "/attendance", label: "Class attendance", icon: CalendarCheck },
      { to: "/classes", label: "My classes", icon: GraduationCap },
      { to: "/assessments", label: "CBT tests & exams", icon: FileQuestion },
    ],
  },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data, mutate, resetDemo, school, signOut } = usePortal();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const t = data.teacher;
  const unread = data.notifications.filter((n) => !n.read).length;

  return (
    <SidebarProvider>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="px-4 py-5">
          <Link to="/" className="flex items-center gap-3">
            <LogoMark className="size-9" />
            <div className="leading-tight">
              <p className="font-display text-lg font-semibold text-sidebar-accent-foreground">
                Classynk
              </p>
              <p className="text-[11px] uppercase tracking-widest text-sidebar-primary">
                Teacher portal
              </p>
            </div>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          {NAV.map((g) => (
            <SidebarGroup key={g.group}>
              <SidebarGroupLabel className="text-sidebar-foreground/60">
                {g.group}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {g.items.map((item) => {
                    const active =
                      item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
                    return (
                      <SidebarMenuItem key={item.to}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground"
                        >
                          <Link to={item.to}>
                            <item.icon />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarFooter className="p-4">
          <div className="rounded-xl bg-sidebar-accent p-3 text-xs text-sidebar-foreground">
            <p className="font-semibold text-sidebar-accent-foreground">Demo mode</p>
            <p className="mt-1 opacity-80">Changes are saved in this browser only.</p>
            <button
              onClick={resetDemo}
              className="mt-2 inline-flex items-center gap-1 font-medium text-sidebar-primary hover:underline"
            >
              <RotateCcw className="size-3" /> Reset demo data
            </button>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="bg-background">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <SidebarTrigger />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-muted-foreground">
              {school?.schoolName ?? "Classynk school"} · First Term 2026/2027
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
                <Bell className="size-5" />
                {unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-highlight text-[10px] font-bold text-highlight-foreground">
                    {unread}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                Notifications
                {unread > 0 && (
                  <button
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={() =>
                      void mutate(
                        (d) => ({
                          ...d,
                          notifications: d.notifications.map((n) => ({ ...n, read: true })),
                        }),
                        { delay: 200 },
                      )
                    }
                  >
                    Mark all read
                  </button>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {data.notifications.map((n) => (
                <DropdownMenuItem
                  key={n.id}
                  className="flex flex-col items-start gap-0.5"
                  onSelect={() =>
                    void mutate(
                      (d) => ({
                        ...d,
                        notifications: d.notifications.map((x) =>
                          x.id === n.id ? { ...x, read: true } : x,
                        ),
                      }),
                      { delay: 150 },
                    )
                  }
                >
                  <span className="flex w-full items-center gap-2 text-sm font-medium">
                    {!n.read && <span className="size-2 rounded-full bg-highlight" />}
                    {n.title}
                  </span>
                  <span className="text-xs text-muted-foreground">{n.body}</span>
                  <span className="text-[11px] text-muted-foreground">{fmtDateTime(n.at)}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-muted"
                aria-label="Account menu"
              >
                <Initials
                  name={`${t.firstName} ${t.lastName}`}
                  className="bg-primary text-primary-foreground"
                />
                <span className="hidden text-sm font-medium sm:inline">{t.lastName}</span>
                <ChevronDown className="hidden size-4 text-muted-foreground sm:inline" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel>
                <p className="text-sm font-semibold">
                  {t.firstName} {t.lastName}
                </p>
                <p className="text-xs font-normal text-muted-foreground">
                  {t.employeeId} · Class teacher
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/profile">
                  <User className="size-4" />
                  My profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/salary">
                  <Wallet className="size-4" />
                  Salary &amp; staff info
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={() => setConfirmSignOut(true)}
              >
                <LogOut className="size-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <div className="mx-auto min-w-0 w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </div>
        <AlertDialog open={confirmSignOut} onOpenChange={setConfirmSignOut}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Log out of Classynk?</AlertDialogTitle>
              <AlertDialogDescription>
                You'll be signed out of the teacher portal. Your demo changes stay saved in this
                browser.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Stay signed in</AlertDialogCancel>
              <AlertDialogAction onClick={signOut}>Log out</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SidebarInset>
    </SidebarProvider>
  );
}
