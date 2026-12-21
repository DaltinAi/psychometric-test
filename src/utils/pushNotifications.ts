"use client";

import { deleteToken, getMessaging, getToken, isSupported, onMessage, type Messaging } from "firebase/messaging";
import { toast } from "sonner";
import { firebaseConfig, getFirebaseApp, isFirebaseConfigured, VAPID_KEY } from "@/firebase/firebase";
import { registerPushDevice, unregisterPushDeviceToken } from "@/utils/notificationsApi";

/**
 * Web push through Firebase Cloud Messaging. The backend sends to the FCM tokens registered here; the browser
 * shows the notification itself (via src/app/firebase-messaging-sw.js/route.ts) when the tab is in the background,
 * and onMessage shows a toast when it is in the foreground.
 *
 * Needs the Firebase web app config (public values from the Firebase console) and a Web Push VAPID key.
 */

const TOKEN_STORAGE_KEY = "edvia_push_token";
/** Fired on window when a push arrives in the foreground, so the bell can refresh. */
export const PUSH_RECEIVED_EVENT = "edvia:notification";

export const isPushConfigured = (): boolean => Boolean(isFirebaseConfigured() && VAPID_KEY);

let messagingPromise: Promise<Messaging | null> | null = null;
const getMessagingIfSupported = (): Promise<Messaging | null> => {
	if (!messagingPromise) {
		messagingPromise = (async () => {
			if (typeof window === "undefined" || !isPushConfigured()) return null;
			if (!("serviceWorker" in navigator) || !("Notification" in window)) return null;
			if (!(await isSupported())) return null;
			const app = getFirebaseApp();
			return app ? getMessaging(app) : null;
		})();
	}
	return messagingPromise;
};

export type PushState = "unsupported" | "default" | "granted" | "denied";

export const getPushState = async (): Promise<PushState> => {
	if (!(await getMessagingIfSupported())) return "unsupported";
	return Notification.permission as PushState;
};

const registerServiceWorker = (): Promise<ServiceWorkerRegistration> => {
	// Served from the TypeScript route handler at src/app/firebase-messaging-sw.js/route.ts.
	const params = new URLSearchParams({
		apiKey: firebaseConfig.apiKey || "",
		authDomain: firebaseConfig.authDomain || "",
		projectId: firebaseConfig.projectId || "",
		messagingSenderId: firebaseConfig.messagingSenderId || "",
		appId: firebaseConfig.appId || "",
	});
	return navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params.toString()}`, {
		scope: "/firebase-cloud-messaging-push-scope",
	});
};

let foregroundListenerAttached = false;
const attachForegroundListener = (messaging: Messaging) => {
	if (foregroundListenerAttached) return;
	foregroundListenerAttached = true;
	onMessage(messaging, (payload) => {
		const title = payload.notification?.title || "Edvia";
		const body = payload.notification?.body;
		const link = payload.fcmOptions?.link || payload.data?.link;
		toast(title, {
			description: body,
			action: link ? { label: "Open", onClick: () => window.location.assign(link) } : undefined,
		});
		window.dispatchEvent(new Event(PUSH_RECEIVED_EVENT));
	});
};

/** Gets (or refreshes) this browser's FCM token and registers it with the backend. Requires permission granted. */
const syncToken = async (messaging: Messaging): Promise<boolean> => {
	const registration = await registerServiceWorker();
	const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
	if (!token) return false;
	await registerPushDevice(token);
	window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
	attachForegroundListener(messaging);
	return true;
};

/** Asks for notification permission (call from a click) and registers this browser for push. */
export const enablePush = async (): Promise<PushState> => {
	const messaging = await getMessagingIfSupported();
	if (!messaging) return "unsupported";
	const permission = await Notification.requestPermission();
	if (permission !== "granted") return permission as PushState;
	await syncToken(messaging);
	return "granted";
};

/** On sign-in / page load: if permission was granted before, refresh the token silently (tokens rotate). */
export const syncPushIfGranted = async (): Promise<void> => {
	try {
		const messaging = await getMessagingIfSupported();
		if (messaging && Notification.permission === "granted") await syncToken(messaging);
	} catch {
		// Push is best-effort; in-app notifications still work.
	}
};

/** On sign-out: stop pushes to this browser for the signed-out account. Must run while still authenticated. */
export const unregisterPushDevice = async (): Promise<void> => {
	const token = typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;
	if (!token) return;
	window.localStorage.removeItem(TOKEN_STORAGE_KEY);
	try {
		await unregisterPushDeviceToken(token);
		const messaging = await getMessagingIfSupported();
		if (messaging) await deleteToken(messaging);
	} catch {
		// Best-effort.
	}
};
