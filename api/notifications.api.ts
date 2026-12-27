import axiosClient from "./axiosInstance";

export interface PortalNotification {
  _id: string;
  announcementId?: string;
  title: string;
  message: string;
  type: string;
  sourceType: string;
  target: {
    scope: string;
    userIds: string[];
    role?: string;
  };
  createdAt: string;
  updatedAt: string;
  isRead: boolean;
  readAt: string | null;
  isRetracted: boolean;
}

export interface NotificationListResponse {
  notifications: PortalNotification[];
  unreadCount: number;
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export const notificationsQueryKey = (schoolId?: string, userId?: string) =>
  ["notifications", schoolId, userId] as const;

export const getNotifications = async (): Promise<NotificationListResponse> => {
  const response = await axiosClient.get("/notification/my");
  const result = response.data.data as NotificationListResponse | undefined;

  if (
    !result ||
    !Array.isArray(result.notifications) ||
    typeof result.unreadCount !== "number" ||
    !result.pagination
  ) {
    throw new Error("The server returned an invalid notifications response.");
  }

  return result;
};

export const markAllNotificationsRead = async (): Promise<void> => {
  await axiosClient.patch("/notification/read-all");
};
