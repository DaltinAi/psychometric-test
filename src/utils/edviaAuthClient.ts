import axios, { AxiosError } from "axios";

export interface EdviaAuthUser {
	userId: string;
	firebase_uid?: string;
	email: string;
	first_name: string;
	middle_name: string;
	last_name: string;
	phone_number: string;
	user_type: string;
	country_assigned: string[];
	is_active: boolean;
	created_at: string;
	updated_at: string;
}

export interface EdviaAuthResponse {
	access_token: string;
	refresh_token?: string;
	token_type: string;
	expires_in: number;
	user?: EdviaAuthUser;
}

export interface EdviaSessionSnapshot {
	accessToken: string | null;
	user: EdviaAuthUser | null;
}

type AuthListener = (snapshot: EdviaSessionSnapshot) => void;

export const AUTH_SERVICE_HOST = (process.env.NEXT_PUBLIC_AUTH_SERVICE_URL || "").replace(/\/$/, "");

const authHttp = axios.create({
	baseURL: `${AUTH_SERVICE_HOST}/auth`,
	withCredentials: true,
	headers: {
		"Content-Type": "application/json",
	},
});

const POST_AUTH_REDIRECT_KEY = "edvia_post_auth_redirect";
const EXPIRY_SKEW_MS = 30_000;

let accessToken: string | null = null;
let expiresAtMs = 0;
let currentUser: EdviaAuthUser | null = null;
let refreshPromise: Promise<string | null> | null = null;
const listeners = new Set<AuthListener>();

const emit = () => {
	const snap: EdviaSessionSnapshot = { accessToken, user: currentUser };
	listeners.forEach((fn) => fn(snap));
};

const applyAuthResponse = (data: EdviaAuthResponse) => {
	accessToken = data.access_token || null;
	expiresAtMs = data.expires_in ? Date.now() + data.expires_in * 1000 : Date.now() + 14 * 60_000;
	if (data.user) {
		currentUser = data.user;
	}
	emit();
};

const clearSession = () => {
	accessToken = null;
	expiresAtMs = 0;
	currentUser = null;
	emit();
};

export const subscribeAuthChange = (listener: AuthListener): (() => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

export const getCurrentSession = (): EdviaSessionSnapshot => ({
	accessToken,
	user: currentUser,
});

export const setPostAuthRedirect = (path: string) => {
	if (typeof window === "undefined") return;
	window.sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, path);
};

export const consumePostAuthRedirect = (): string | null => {
	if (typeof window === "undefined") return null;
	const target = window.sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
	if (target) {
		window.sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
	}
	return target;
};

export const getAuthErrorMessage = (error: unknown, fallback = "Authentication failed. Please try again."): string => {
	const err = error as AxiosError<{ message?: string; error?: string }>;
	return err?.response?.data?.message || err?.response?.data?.error || fallback;
};

/** Refreshes the in-memory RS256 access token using the HttpOnly edvia_refresh_token cookie. */
export const refreshAccessToken = async (): Promise<string | null> => {
	if (refreshPromise) return refreshPromise;
	refreshPromise = (async () => {
		try {
			const res = await authHttp.post<EdviaAuthResponse>("/refresh", {});
			if (!res.data?.access_token) {
				clearSession();
				return null;
			}
			applyAuthResponse(res.data);
			if (!currentUser && res.data.access_token) {
				try {
					const meRes = await authHttp.get<{ user: EdviaAuthUser }>("/me", {
						headers: { Authorization: `Bearer ${res.data.access_token}` },
					});
					currentUser = meRes.data.user;
					emit();
				} catch {
					// Keep token; caller may retry /auth/me.
				}
			}
			return accessToken;
		} catch {
			clearSession();
			return null;
		} finally {
			refreshPromise = null;
		}
	})();
	return refreshPromise;
};

export const restoreSession = async (): Promise<EdviaSessionSnapshot> => {
	await refreshAccessToken();
	return getCurrentSession();
};

export const getAccessToken = async (opts?: { forceRefresh?: boolean }): Promise<string | null> => {
	if (refreshPromise) {
		await refreshPromise;
	}
	if (!opts?.forceRefresh && accessToken && Date.now() < expiresAtMs - EXPIRY_SKEW_MS) {
		return accessToken;
	}
	if (!accessToken && !opts?.forceRefresh) {
		return null;
	}
	return refreshAccessToken();
};

export const loginWithEmail = async (email: string, password: string): Promise<EdviaAuthResponse> => {
	const res = await authHttp.post<EdviaAuthResponse>("/login", {
		email: email.trim(),
		password,
	});
	applyAuthResponse(res.data);
	return res.data;
};

export const registerWithEmail = async (payload: {
	email: string;
	password: string;
	first_name: string;
	last_name: string;
	phone_number?: string;
}): Promise<EdviaAuthResponse> => {
	const res = await authHttp.post<EdviaAuthResponse>("/register", {
		email: payload.email.trim(),
		password: payload.password,
		first_name: payload.first_name.trim(),
		last_name: payload.last_name.trim(),
		phone_number: payload.phone_number?.trim() || undefined,
		user_type: "Student",
	});
	applyAuthResponse(res.data);
	return res.data;
};

export const sendPhoneOtp = async (
	phoneNumber: string,
): Promise<{ success: boolean; message: string; user_id?: string | null }> => {
	const res = await authHttp.post<{ success: boolean; message: string; user_id?: string | null }>("/otp/send", {
		phone_number: phoneNumber.trim(),
	});
	return res.data;
};

export const verifyPhoneOtp = async (payload: {
	phone_number: string;
	otp: string;
	first_name?: string;
	last_name?: string;
	email?: string;
}): Promise<EdviaAuthResponse> => {
	const res = await authHttp.post<EdviaAuthResponse>("/otp/verify", {
		phone_number: payload.phone_number.trim(),
		otp: payload.otp.trim(),
		first_name: payload.first_name?.trim() || undefined,
		last_name: payload.last_name?.trim() || undefined,
		email: payload.email?.trim() || undefined,
	});
	applyAuthResponse(res.data);
	return res.data;
};

export const forgotPassword = async (email: string): Promise<{ message: string }> => {
	const res = await authHttp.post<{ message: string }>("/forgot-password", {
		email: email.trim(),
	});
	return res.data;
};

export const logout = async (): Promise<void> => {
	// Stop push notifications to this browser while the session is still valid (lazy import avoids a cycle).
	await import("@/utils/pushNotifications").then((push) => push.unregisterPushDevice()).catch(() => undefined);
	try {
		await authHttp.post("/logout", {});
	} catch {
		// Always clear local auth state even if network call fails.
	} finally {
		clearSession();
	}
};
