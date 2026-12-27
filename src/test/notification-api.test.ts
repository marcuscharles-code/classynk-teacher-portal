import { beforeEach, describe, expect, it, vi } from "vitest";
import axiosClient from "../../api/axiosInstance";
import {
  getMyNotifications,
  markAllNotificationsRead,
  myNotificationsQueryKey,
} from "../../api/notification.api";

vi.mock("../../api/axiosInstance", () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));

describe("Teacher notifications API", () => {
  beforeEach(() => {
    vi.mocked(axiosClient.get).mockReset();
    vi.mocked(axiosClient.patch).mockReset();
  });

  it("loads the notification list, unread total, and pagination", async () => {
    const result = {
      notifications: [{ _id: "notice-1", title: "Mid-Term Break", isRead: false }],
      unreadCount: 1,
      pagination: { total: 1, page: 1, limit: 20, pages: 1 },
    };
    vi.mocked(axiosClient.get).mockResolvedValue({ data: { success: true, data: result } });

    await expect(getMyNotifications()).resolves.toEqual(result);
    expect(axiosClient.get).toHaveBeenCalledExactlyOnceWith("/notification/my");
  });

  it("marks notifications read through the supplied read-all endpoint", async () => {
    vi.mocked(axiosClient.patch).mockResolvedValue({ data: { success: true } });
    await markAllNotificationsRead();
    expect(axiosClient.patch).toHaveBeenCalledExactlyOnceWith("/notification/read-all", {});
  });

  it("scopes the cache to the signed-in school and user", () => {
    expect(myNotificationsQueryKey("school-1", "teacher-1")).toEqual([
      "notifications",
      "school-1",
      "teacher-1",
    ]);
  });
});
