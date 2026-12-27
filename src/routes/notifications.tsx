import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Bell,
  BellRing,
  CalendarDays,
  Check,
  FileText,
  Loader2,
  Megaphone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel } from "@/components/portal/ui";
import { usePortal } from "@/lib/portal-store";
import { fmtDateTime } from "@/lib/dates";
import {
  getMyNotifications,
  markAllNotificationsRead,
  myNotificationsQueryKey,
  type MyNotificationsResponse,
} from "../../api/notification.api";

function notificationIcon(type: string): LucideIcon {
  const normalized = type.toLowerCase();
  if (normalized.includes("announcement")) return Megaphone;
  if (normalized.includes("exam") || normalized.includes("assessment")) return FileText;
  if (normalized.includes("calendar") || normalized.includes("event")) return CalendarDays;
  if (normalized.includes("security")) return ShieldCheck;
  if (normalized.includes("assignment")) return Check;
  return Bell;
}

export const Route = createFileRoute("/notifications")({
  validateSearch: z.object({ filter: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Notifications · Classynk Teacher Portal" },
      {
        name: "description",
        content: "Read school announcements and important teacher portal updates.",
      },
      { property: "og:title", content: "Notifications · Classynk Teacher Portal" },
      {
        property: "og:description",
        content: "Read school announcements and important teacher portal updates.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { auth } = usePortal();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const queryKey = myNotificationsQueryKey(auth?.user.schoolId, auth?.user.id);
  const notificationsQuery = useQuery({
    queryKey,
    queryFn: getMyNotifications,
    enabled: Boolean(auth?.user.id),
    refetchInterval: 30_000,
    retry: false,
  });
  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async () => {
      const readAt = new Date().toISOString();
      queryClient.setQueryData<MyNotificationsResponse>(queryKey, (current) =>
        current
          ? {
              ...current,
              unreadCount: 0,
              notifications: current.notifications.map((notification) => ({
                ...notification,
                isRead: true,
                readAt: notification.readAt ?? readAt,
              })),
            }
          : current,
      );
      toast.success("All notifications marked as read");
      await queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => {
      toast.error(
        typeof error === "object" && error !== null && "message" in error
          ? String(
              (error as { message?: unknown }).message ?? "Could not mark notifications as read",
            )
          : "Could not mark notifications as read",
      );
      void queryClient.invalidateQueries({ queryKey });
    },
  });
  const filter = search.filter === "unread" ? "unread" : "all";
  const notifications = notificationsQuery.data?.notifications ?? [];
  const visibleNotifications = notifications.filter(
    (notification) => !notification.isRetracted && (filter === "all" || !notification.isRead),
  );

  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const totalCount = notificationsQuery.data?.pagination.total ?? notifications.length;

  return (
    <div className="space-y-6">


      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Recent updates</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {totalCount} notification{totalCount === 1 ? "" : "s"} in your inbox
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 rounded-xl border bg-card p-1"
              aria-label="Notification filter"
            >
              <Button
                size="sm"
                className="rounded-lg"
                variant={filter === "all" ? "secondary" : "ghost"}
                onClick={() => void navigate({ search: { filter: undefined } })}
              >
                All <span className="ml-1 text-xs text-muted-foreground">{totalCount}</span>
              </Button>
              <Button
                size="sm"
                className="rounded-lg"
                variant={filter === "unread" ? "secondary" : "ghost"}
                onClick={() => void navigate({ search: { filter: "unread" } })}
              >
                Unread <span className="ml-1 text-xs text-muted-foreground">{unreadCount}</span>
              </Button>
            </div>
       
            <Button
              className="rounded-xl"
              onClick={() => markAllMutation.mutate()}
              disabled={unreadCount === 0 || markAllMutation.isPending}
            >
              {markAllMutation.isPending ? <Loader2 className="animate-spin" /> : <Check />}
              Mark all read
            </Button>
          </div>
        </div>

        {notificationsQuery.isPending ? (
          <div className="space-y-3" role="status" aria-label="Loading notifications">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="flex animate-pulse items-start gap-4 rounded-2xl border bg-card p-5"
              >
                <div className="size-11 shrink-0 rounded-xl bg-muted" />
                <div className="min-w-0 flex-1 space-y-3 py-1">
                  <div className="h-4 w-1/3 rounded bg-muted" />
                  <div className="h-3 w-5/6 rounded bg-muted" />
                  <div className="h-3 w-1/4 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : notificationsQuery.isError ? (
          <Panel>
            <EmptyState
              icon={AlertCircle}
              title="Notifications could not be loaded"
              description="Check your connection and try again."
              action={
                <Button
                  variant="outline"
                  onClick={() => void notificationsQuery.refetch()}
                  disabled={notificationsQuery.isFetching}
                >
                  <RefreshCw
                    className={notificationsQuery.isFetching ? "animate-spin" : undefined}
                  />
                  Try again
                </Button>
              }
            />
          </Panel>
        ) : visibleNotifications.length === 0 ? (
          <Panel>
            <EmptyState
              icon={filter === "unread" ? Check : Bell}
              title={filter === "unread" ? "You’re all caught up" : "No notifications yet"}
              description={
                filter === "unread"
                  ? "There are no unread updates waiting for you."
                  : "School announcements and updates will appear here."
              }
            />
          </Panel>
        ) : (
          <ul className="space-y-3">
            {visibleNotifications.map((notification) => {
              const NotificationIcon = notificationIcon(notification.type);
              return (
                <li
                  key={notification._id}
                  className={`group relative grid grid-cols-[auto_minmax(0,1fr)] gap-4 overflow-hidden rounded-2xl border p-4 transition-colors sm:p-5 ${notification.isRead ? "bg-card hover:bg-muted/30" : "border-highlight/50 bg-secondary/45 hover:bg-secondary/65"}`}
                >
                  {!notification.isRead && (
                    <span className="absolute inset-y-0 left-0 w-1 bg-highlight" aria-hidden />
                  )}
            
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold leading-6">{notification.title}</h3>
                          {!notification.isRead && (
                            <span className="rounded-full bg-highlight/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-foreground">
                              New
                            </span>
                          )}
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                          {notification.message}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {fmtDateTime(notification.createdAt)}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
