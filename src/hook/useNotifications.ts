"use client";

import { useNotificationsContext } from "@/context/NotificationContext";

/**
 * In-app notifications hook backed by NotificationProvider (/api/v1/notifications + optional FCM push).
 */
export function useNotifications(_limit = 20) {
	return useNotificationsContext();
}

export default useNotifications;
