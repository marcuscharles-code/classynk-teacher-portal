import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CalendarCheck,
  ClipboardList,
  ChevronDown,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  User,
  FileQuestion,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Sidebar,
  SidebarContent,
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
import { getMyNotifications, myNotificationsQueryKey } from "../../../api/notification.api";
import { Initials } from "./ui";

const notificationCountLabel = (count: number) => (count > 99 ? "99+" : String(count));

const NAV = [
  {
    group: "Overview",
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard },
      { to: "/notifications", label: "Notifications", icon: Bell },
      { to: "/profile", label: "My profile", icon: User },
      { to: "/notifications", label: "Notifications", icon: Bell },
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
  const { data, auth, school, signOut } = usePortal();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const t = data.teacher;
  const notificationsQuery = useQuery({
    queryKey: myNotificationsQueryKey(auth?.user.schoolId, auth?.user.id),
    queryFn: getMyNotifications,
    enabled: Boolean(auth?.user.id),
    refetchInterval: 30_000,
    retry: false,
  });
  const unread = notificationsQuery.data?.unreadCount ?? 0;

  return (
    <SidebarProvider>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="px-4 py-5">
          <Link to="/" className="flex items-center gap-3">
            <img src="/CLASSYNK.orange.png" alt="Classynk Logo" className="h-10 w-auto" />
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
                            {item.to === "/notifications" && unread > 0 && (
                              <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-highlight px-1.5 text-[10px] font-bold leading-5 text-highlight-foreground">
                                {unread > 99 ? "99+" : unread}
                              </span>
                            )}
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
      </Sidebar>
      <SidebarInset className="bg-background">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <SidebarTrigger />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-muted-foreground">
              {school?.schoolName ?? "Classynk school"} · First Term 2026/2027
            </p>
          </div>
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative"
            aria-label="Notifications"
          >
            <Link to="/notifications" aria-label="Notifications">
              <Bell className="size-5" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-highlight px-1 text-[9px] font-bold leading-4 text-highlight-foreground">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
          </Button>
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
