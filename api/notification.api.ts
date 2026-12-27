import axiosClient from "./axiosInstance";

export interface ApiNotification {
  _id: string;
  announcementId?: string;
  createdAt: string;
  createdBy: string;
  isRetracted: boolean;
  message: string;
  schoolId: string;
  sourceType: string;
  target: {
    scope: string;
    userIds: string[];
    role?: string;
  };
  title: string;
  type: string;
  updatedAt: string;
  isRead: boolean;
  readAt: string | null;
}

export interface MyNotificationsResponse {
  notifications: ApiNotification[];
  unreadCount: number;
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export const myNotificationsQueryKey = (schoolId?: string, userId?: string) =>
  ["notifications", schoolId ?? null, userId ?? null] as const;

export async function getMyNotifications(): Promise<MyNotificationsResponse> {
  const response = await axiosClient.get<{ data: MyNotificationsResponse }>("/notification/my");
  return response.data.data;
}

export async function markAllNotificationsRead(): Promise<unknown> {
  const response = await axiosClient.patch("/notification/read-all", {});
  return response.data;
}
