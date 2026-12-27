import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Bell, Check, Loader2, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, StatusBadge } from "@/components/portal/ui";
import { usePortal } from "@/lib/portal-store";
import { fmtDateTime } from "@/lib/dates";
import {
  getMyNotifications,
  markAllNotificationsRead,
  myNotificationsQueryKey,
  type MyNotificationsResponse,
} from "../../api/notification.api";

export const Route = createFileRoute("/notifications")({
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
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const notifications = notificationsQuery.data?.notifications ?? [];
  const visibleNotifications = useMemo(
    () =>
      notifications.filter(
        (notification) => !notification.isRetracted && (filter === "all" || !notification.isRead),
      ),
    [filter, notifications],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        description="School announcements and updates sent to your teacher account."
        actions={
          <Button
            variant="outline"
            onClick={() => markAllMutation.mutate()}
            disabled={!notificationsQuery.data?.unreadCount || markAllMutation.isPending}
          >
            {markAllMutation.isPending ? <Loader2 className="animate-spin" /> : <Check />}
            Mark all as read
            {notificationsQuery.data?.unreadCount
              ? ` (${notificationsQuery.data.unreadCount})`
              : ""}
          </Button>
        }
      />

      <Panel>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Your inbox</h2>
            <p className="text-sm text-muted-foreground">
              {notificationsQuery.data?.unreadCount ?? 0} unread ·{" "}
              {notificationsQuery.data?.pagination.total ?? notifications.length} total
            </p>
          </div>
          <div
            className="flex items-center gap-1 rounded-lg border p-1"
            aria-label="Notification filter"
          >
            <Button
              size="sm"
              variant={filter === "all" ? "secondary" : "ghost"}
              onClick={() => setFilter("all")}
            >
              All
            </Button>
            <Button
              size="sm"
              variant={filter === "unread" ? "secondary" : "ghost"}
              onClick={() => setFilter("unread")}
            >
              Unread
            </Button>
          </div>
        </div>

        {notificationsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
          >
            <Loader2 className="size-4 animate-spin" />
            Loading notifications…
          </div>
        ) : notificationsQuery.isError ? (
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
                <RefreshCw className={notificationsQuery.isFetching ? "animate-spin" : undefined} />
                Try again
              </Button>
            }
          />
        ) : visibleNotifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === "unread" ? "You’re all caught up" : "No notifications yet"}
            description={
              filter === "unread"
                ? "There are no unread notifications."
                : "School announcements and updates will appear here."
            }
          />
        ) : (
          <ul className="divide-y">
            {visibleNotifications.map((notification) => (
              <li
                key={notification._id}
                className={`grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4 sm:gap-4 ${notification.isRead ? "" : "-mx-2 rounded-xl bg-secondary/35 px-2"}`}
              >
                <span
                  className={`mt-2 size-2.5 rounded-full ${notification.isRead ? "bg-border" : "bg-highlight"}`}
                  aria-label={notification.isRead ? "Read" : "Unread"}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{notification.title}</h3>
                    <StatusBadge
                      status={notification.isRead ? "graded" : "pending"}
                      label={notification.isRead ? "Read" : "New"}
                    />
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {notification.message}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>{fmtDateTime(notification.createdAt)}</span>
                    <span className="capitalize">{notification.type.replaceAll("_", " ")}</span>
                    <span className="capitalize">{notification.sourceType}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
