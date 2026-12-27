import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Bell, Loader2, Megaphone, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel } from "@/components/portal/ui";
import { fmtDateTime } from "@/lib/dates";
import { usePortal } from "@/lib/portal-store";
import {
  getNotifications,
  markAllNotificationsRead,
  notificationsQueryKey,
  type NotificationListResponse,
} from "../../api/notifications.api";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications · Classynk Teacher Portal" },
      { name: "description", content: "View school announcements and notifications." },
    ],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { auth } = usePortal();
  const queryClient = useQueryClient();
  const queryKey = notificationsQueryKey(auth?.user.schoolId, auth?.user.id);
  const notificationsQuery = useQuery({
    queryKey,
    queryFn: getNotifications,
    retry: false,
    refetchInterval: 60_000,
  });
  const markAllRead = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async () => {
      queryClient.setQueryData<NotificationListResponse>(queryKey, (current) =>
        current
          ? {
              ...current,
              unreadCount: 0,
              notifications: current.notifications.map((notification) => ({
                ...notification,
                isRead: true,
                readAt: notification.readAt ?? new Date().toISOString(),
              })),
            }
          : current,
      );
      await queryClient.invalidateQueries({ queryKey });
      toast.success("All notifications marked as read.");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Could not mark notifications as read.");
    },
  });

  const result = notificationsQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Updates"
        title="Notifications"
        description="School announcements and updates sent to your teacher account."
        actions={
          result && result.unreadCount > 0 ? (
            <Button
              variant="outline"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
            >
              {markAllRead.isPending && <Loader2 className="animate-spin" />}
              Mark all as read
            </Button>
          ) : undefined
        }
      />

      <Panel>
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
            description={
              (notificationsQuery.error as { message?: string } | null)?.message ||
              "Please check your connection and try again."
            }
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
        ) : !result?.notifications.length ? (
          <EmptyState
            icon={Bell}
            title="You're all caught up"
            description="New school announcements and updates will appear here."
          />
        ) : (
          <ul className="divide-y">
            {result.notifications.map((notification) => (
              <li
                key={notification._id}
                className={`flex gap-4 py-5 first:pt-0 last:pb-0 ${
                  notification.isRead ? "" : "rounded-xl bg-secondary/40 px-4"
                }`}
              >
                <span
                  className={`mt-0.5 grid size-10 shrink-0 place-items-center rounded-full ${
                    notification.isRead
                      ? "bg-muted text-muted-foreground"
                      : "bg-primary text-primary-foreground"
                  }`}
                  aria-hidden="true"
                >
                  <Megaphone className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{notification.title}</h2>
                    {!notification.isRead && (
                      <span className="rounded-full bg-highlight/20 px-2 py-0.5 text-[11px] font-medium text-highlight-foreground">
                        New
                      </span>
                    )}
                    {notification.isRetracted && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                        Retracted
                      </span>
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                    {notification.message}
                  </p>
                  <time
                    className="mt-2 block text-xs text-muted-foreground"
                    dateTime={notification.createdAt}
                  >
                    {fmtDateTime(notification.createdAt)}
                  </time>
                </div>
                {!notification.isRead && (
                  <span
                    className="mt-2 size-2 shrink-0 rounded-full bg-highlight"
                    aria-label="Unread"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
