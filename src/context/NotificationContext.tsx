"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hook/useAuth";
import {
	type AppNotification,
	fetchNotifications,
	fetchUnreadCount,
	markNotificationsRead,
} from "@/utils/notificationsApi";
import {
	enablePush,
	getPushState,
	PUSH_RECEIVED_EVENT,
	syncPushIfGranted,
	type PushState,
} from "@/utils/pushNotifications";

const POLL_MS = 60_000;
const PAGE_SIZE = 20;

interface NotificationContextValue {
	notifications: AppNotification[];
	unreadCount: number;
	loading: boolean;
	loadingMore: boolean;
	hasMore: boolean;
	error: boolean;
	pushState: PushState;
	loadNotifications: () => Promise<void>;
	loadMore: () => Promise<void>;
	refreshCount: () => Promise<void>;
	markAsRead: (id: string) => Promise<void>;
	markAllAsRead: () => Promise<void>;
	turnOnPush: () => Promise<PushState>;
}

const NotificationContext = createContext<NotificationContextValue>({
	notifications: [],
	unreadCount: 0,
	loading: false,
	loadingMore: false,
	hasMore: false,
	error: false,
	pushState: "unsupported",
	loadNotifications: async () => undefined,
	loadMore: async () => undefined,
	refreshCount: async () => undefined,
	markAsRead: async () => undefined,
	markAllAsRead: async () => undefined,
	turnOnPush: async () => "unsupported",
});

export const useNotificationsContext = () => useContext(NotificationContext);

/**
 * Shared in-app notification state backed by psychometric-test-backend (/api/v1/notifications)
 * plus optional FCM Web Push. Prevents duplicate polling across desktop + mobile navbars, skips initial
 * load toasts, deduplicates toasts via toastedIds, and shows native browser notifications when permitted.
 */
export function NotificationProvider({ children }: { children: React.ReactNode }) {
	const { isAnonymous, loading: authLoading } = useAuth();
	const [notifications, setNotifications] = useState<AppNotification[]>([]);
	const [unreadCount, setUnreadCount] = useState(0);
	const [nextBefore, setNextBefore] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [loadingMore, setLoadingMore] = useState(false);
	const [error, setError] = useState(false);
	const [pushState, setPushState] = useState<PushState>("unsupported");

	const isFirstLoad = useRef(true);
	const toastedIds = useRef<Set<string>>(new Set());
	const lastSyncedUnread = useRef<number | null>(null);

	const announceNewItems = useCallback((items: AppNotification[]) => {
		if (isFirstLoad.current) {
			isFirstLoad.current = false;
			items.forEach((item) => toastedIds.current.add(item.id));
			return;
		}
		items.forEach((item) => {
			if (item.readAt || toastedIds.current.has(item.id)) return;
			toastedIds.current.add(item.id);
			toast.info(item.title || "New Notification", {
				id: item.id,
				description: item.body || "You have a new notification",
				duration: 5000,
			});
			if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
				try {
					new Notification(item.title || "Edvia - New Update", {
						body: item.body || "You have a new update on Edvia",
						icon: "/logo/png/sideLogoDark.png",
						badge: "/logo/svg/logomarkColoured.svg",
						tag: item.id,
					});
				} catch {
					// Ignore if browser blocks direct Notification constructor.
				}
			}
		});
	}, []);

	const loadNotifications = useCallback(async () => {
		if (isAnonymous) return;
		setLoading(true);
		setError(false);
		try {
			const page = await fetchNotifications({ limit: PAGE_SIZE });
			setNotifications(page.notifications);
			setUnreadCount(page.unreadCount);
			setNextBefore(page.nextBefore ?? null);
			lastSyncedUnread.current = page.unreadCount;
			announceNewItems(page.notifications);
		} catch {
			setError(true);
		} finally {
			setLoading(false);
		}
	}, [isAnonymous, announceNewItems]);

	const loadMore = useCallback(async () => {
		if (isAnonymous || !nextBefore || loadingMore) return;
		setLoadingMore(true);
		try {
			const page = await fetchNotifications({ before: nextBefore, limit: PAGE_SIZE });
			setNotifications((prev) => {
				const seen = new Set(prev.map((item) => item.id));
				return [...prev, ...page.notifications.filter((item) => !seen.has(item.id))];
			});
			setNextBefore(page.nextBefore ?? null);
		} catch {
			// Best-effort pagination.
		} finally {
			setLoadingMore(false);
		}
	}, [isAnonymous, nextBefore, loadingMore]);

	const refreshCount = useCallback(async () => {
		if (isAnonymous) return;
		try {
			const nextUnread = await fetchUnreadCount();
			setUnreadCount(nextUnread);
			if (lastSyncedUnread.current !== null && nextUnread !== lastSyncedUnread.current) {
				void loadNotifications();
			}
		} catch {
			// Not linked to a student/school account yet, or offline: hide the badge quietly.
		}
	}, [isAnonymous, loadNotifications]);

	useEffect(() => {
		if (authLoading) return;
		if (isAnonymous) {
			isFirstLoad.current = true;
			toastedIds.current.clear();
			lastSyncedUnread.current = null;
			setNotifications([]);
			setUnreadCount(0);
			setNextBefore(null);
			setError(false);
			setPushState("unsupported");
			return;
		}

		void loadNotifications();
		void syncPushIfGranted();
		void getPushState().then(setPushState);

		const interval = window.setInterval(() => {
			if (document.visibilityState === "visible") void refreshCount();
		}, POLL_MS);

		const onFocus = () => void refreshCount();
		const onPush = () => {
			void loadNotifications();
		};

		window.addEventListener("focus", onFocus);
		window.addEventListener(PUSH_RECEIVED_EVENT, onPush);
		return () => {
			window.clearInterval(interval);
			window.removeEventListener("focus", onFocus);
			window.removeEventListener(PUSH_RECEIVED_EVENT, onPush);
		};
	}, [authLoading, isAnonymous, loadNotifications, refreshCount]);

	const markAsRead = useCallback(async (id: string) => {
		setNotifications((prev) =>
			prev.map((n) => (n.id === id ? { ...n, readAt: n.readAt ?? new Date().toISOString() } : n)),
		);
		try {
			const updatedUnread = await markNotificationsRead([id]);
			setUnreadCount(updatedUnread);
			lastSyncedUnread.current = updatedUnread;
		} catch {
			// Best-effort optimistic update.
		}
	}, []);

	const markAllAsRead = useCallback(async () => {
		setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
		try {
			const updatedUnread = await markNotificationsRead("all");
			setUnreadCount(updatedUnread);
			lastSyncedUnread.current = updatedUnread;
		} catch {
			void loadNotifications();
		}
	}, [loadNotifications]);

	const turnOnPush = useCallback(async () => {
		const nextState = await enablePush();
		setPushState(nextState);
		return nextState;
	}, []);

	const value = useMemo<NotificationContextValue>(
		() => ({
			notifications,
			unreadCount,
			loading,
			loadingMore,
			hasMore: Boolean(nextBefore),
			error,
			pushState,
			loadNotifications,
			loadMore,
			refreshCount,
			markAsRead,
			markAllAsRead,
			turnOnPush,
		}),
		[
			notifications,
			unreadCount,
			loading,
			loadingMore,
			nextBefore,
			error,
			pushState,
			loadNotifications,
			loadMore,
			refreshCount,
			markAsRead,
			markAllAsRead,
			turnOnPush,
		],
	);

	return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
