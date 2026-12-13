import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, CalendarCheck, ClipboardList, GraduationCap, LayoutDashboard, LineChart, RotateCcw, User, Wallet, FileQuestion } from "lucide-react";
import type { ReactNode } from "react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { usePortal } from "@/lib/portal-store";
import { fmtDateTime } from "@/lib/dates";
import { LogoMark } from "./logo";
import { Initials } from "./ui";

const NAV = [
  { group: "Overview", items: [
    { to: "/", label: "Dashboard", icon: LayoutDashboard },
    { to: "/profile", label: "My profile", icon: User },
    { to: "/salary", label: "Salary & staff info", icon: Wallet },
  ] },
  { group: "Teaching", items: [
    { to: "/classes", label: "My classes", icon: GraduationCap },
    { to: "/attendance", label: "Attendance", icon: CalendarCheck },
    { to: "/assignments", label: "Assignments", icon: ClipboardList },
  ] },
  { group: "Assessment", items: [
    { to: "/assessments", label: "CBT tests & exams", icon: FileQuestion },
    { to: "/performance", label: "Student performance", icon: LineChart },
  ] },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data, mutate, resetDemo } = usePortal();
  const t = data.teacher;
  const unread = data.notifications.filter((n) => !n.read).length;

  return (
    <SidebarProvider>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="px-4 py-5">
          <Link to="/" className="flex items-center gap-3">
            <LogoMark className="size-9" />
            <div className="leading-tight">
              <p className="font-display text-lg font-semibold text-sidebar-accent-foreground">Classynk</p>
              <p className="text-[11px] uppercase tracking-widest text-sidebar-primary">Teacher portal</p>
            </div>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          {NAV.map((g) => (
            <SidebarGroup key={g.group}>
              <SidebarGroupLabel className="text-sidebar-foreground/60">{g.group}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {g.items.map((item) => {
                    const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
                    return (
                      <SidebarMenuItem key={item.to}>
                        <SidebarMenuButton asChild isActive={active} className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground">
                          <Link to={item.to}><item.icon /><span>{item.label}</span></Link>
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
            <button onClick={resetDemo} className="mt-2 inline-flex items-center gap-1 font-medium text-sidebar-primary hover:underline">
              <RotateCcw className="size-3" /> Reset demo data
            </button>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="bg-background">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <SidebarTrigger />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-muted-foreground">Lekki Heights Secondary School · First Term 2026/2027</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
                <Bell className="size-5" />
                {unread > 0 && <span className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-highlight text-[10px] font-bold text-highlight-foreground">{unread}</span>}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                Notifications
                {unread > 0 && (
                  <button className="text-xs font-medium text-primary hover:underline"
                    onClick={() => void mutate((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }), { delay: 200 })}>
                    Mark all read
                  </button>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {data.notifications.map((n) => (
                <DropdownMenuItem key={n.id} className="flex flex-col items-start gap-0.5"
                  onSelect={() => void mutate((d) => ({ ...d, notifications: d.notifications.map((x) => x.id === n.id ? { ...x, read: true } : x) }), { delay: 150 })}>
                  <span className="flex w-full items-center gap-2 text-sm font-medium">
                    {!n.read && <span className="size-2 rounded-full bg-highlight" />}{n.title}
                  </span>
                  <span className="text-xs text-muted-foreground">{n.body}</span>
                  <span className="text-[11px] text-muted-foreground">{fmtDateTime(n.at)}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Link to="/profile" className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-muted">
            <Initials name={`${t.firstName} ${t.lastName}`} className="bg-primary text-primary-foreground" />
            <span className="hidden text-sm font-medium sm:inline">{t.title} {t.lastName}</span>
          </Link>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}

