import { beforeEach, describe, expect, it, vi } from "vitest";
import axiosClient from "../../api/axiosInstance";
import { getNotifications, markAllNotificationsRead } from "../../api/notifications.api";

vi.mock("../../api/axiosInstance", () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));

describe("Notifications API", () => {
  beforeEach(() => {
    vi.mocked(axiosClient.get).mockReset();
    vi.mocked(axiosClient.patch).mockReset();
  });

  it("loads the current teacher's notifications and unread count", async () => {
    const result = {
      notifications: [{ _id: "notice-1", title: "School update", isRead: false }],
      unreadCount: 1,
      pagination: { total: 1, page: 1, limit: 20, pages: 1 },
    };
    vi.mocked(axiosClient.get).mockResolvedValue({ data: { success: true, data: result } });

    await expect(getNotifications()).resolves.toEqual(result);
    expect(axiosClient.get).toHaveBeenCalledExactlyOnceWith("/notification/my");
  });

  it("rejects an invalid notifications response", async () => {
    vi.mocked(axiosClient.get).mockResolvedValue({ data: { success: true, data: {} } });

    await expect(getNotifications()).rejects.toThrow("invalid notifications response");
  });

  it("marks all notifications as read through the dedicated endpoint", async () => {
    vi.mocked(axiosClient.patch).mockResolvedValue({ data: { success: true } });

    await markAllNotificationsRead();
    expect(axiosClient.patch).toHaveBeenCalledExactlyOnceWith("/notification/read-all");
  });
});
