import careerCompassAxiosInstance from "@/utils/careerCompassAxiosInstance";

// In-app notifications from psychometric-test-backend (/api/v1/notifications).

export interface AppNotification {
	id: string;
	type: string;
	title: string;
	body: string;
	link: string | null;
	data: Record<string, string> | null;
	readAt: string | null;
	createdAt: string;
}

export interface NotificationPage {
	notifications: AppNotification[];
	unreadCount: number;
	nextBefore: string | null;
}

export const fetchNotifications = async (params?: { before?: string; limit?: number }): Promise<NotificationPage> => {
	const res = await careerCompassAxiosInstance.get<NotificationPage>("/notifications", { params });
	return res.data;
};

export const fetchUnreadCount = async (): Promise<number> => {
	const res = await careerCompassAxiosInstance.get<{ unreadCount: number }>("/notifications/unread-count");
	return res.data.unreadCount;
};

export const markNotificationsRead = async (ids: string[] | "all"): Promise<number> => {
	const res = await careerCompassAxiosInstance.post<{ unreadCount: number }>(
		"/notifications/read",
		ids === "all" ? { all: true } : { ids },
	);
	return res.data.unreadCount;
};

export const registerPushDevice = async (token: string): Promise<{ pushEnabled: boolean }> => {
	const res = await careerCompassAxiosInstance.post<{ pushEnabled: boolean }>("/notifications/devices", { token, platform: "web" });
	return res.data;
};

export const unregisterPushDeviceToken = async (token: string): Promise<void> => {
	await careerCompassAxiosInstance.post("/notifications/devices/unregister", { token, platform: "web" });
};
