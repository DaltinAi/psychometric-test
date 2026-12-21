import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";

/**
 * Firebase web app configuration.
 * Prefers NEXT_PUBLIC_FIREBASE_* (psychometric-test / psychometric-outreach-partner) and falls back to
 * NEXT_PUBLIC_* (B2C-Front-End-Next.js / B2C-Front-End-Internal) so shared env configs work seamlessly.
 */
export const firebaseConfig: FirebaseOptions & Record<string, string> = {
	apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || process.env.NEXT_PUBLIC_API_KEY || "",
	authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || process.env.NEXT_PUBLIC_AUTH_DOMAIN || "",
	projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_PROJECT_ID || "",
	storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_STORAGE_BUCKET || "",
	messagingSenderId:
		process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || process.env.NEXT_PUBLIC_MESSAGING_SENDER_ID || "",
	appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || process.env.NEXT_PUBLIC_APP_ID || "",
};

export const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || process.env.NEXT_PUBLIC_VAPID_KEY || "";

export const isFirebaseConfigured = (): boolean =>
	Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.messagingSenderId && firebaseConfig.appId);

export const getFirebaseApp = (): FirebaseApp | null => {
	if (!isFirebaseConfigured()) return null;
	const existing = getApps().find((candidate) => candidate.name === "[DEFAULT]");
	return existing ?? (getApps().length ? getApp() : initializeApp(firebaseConfig));
};
