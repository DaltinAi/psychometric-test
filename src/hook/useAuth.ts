"use client";

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import {
	type EdviaAuthUser,
	getCurrentSession,
	logout as edviaLogout,
	restoreSession,
	subscribeAuthChange,
} from "@/utils/edviaAuthClient";

export interface AuthUserSummary {
	uid: string;
	email: string;
	displayName: string;
	phoneNumber: string;
	isAnonymous: boolean;
}

export interface UserDetails {
	userId: string;
	email: string;
	firstName: string;
	middleName: string;
	lastName: string;
	hasNoLastName: boolean;
	isVerified: boolean;
	phone: string;
	phoneNumberVerified?: boolean;
	role: string;
	schoolName?: string;
	createdAt?: string;
	updatedAt?: string;
}

const toUserSummary = (u: EdviaAuthUser | null): AuthUserSummary | null => {
	if (!u) return null;
	return {
		uid: u.userId,
		email: u.email,
		displayName: [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email || u.phone_number,
		phoneNumber: u.phone_number || "",
		isAnonymous: false,
	};
};

const toUserDetails = (u: EdviaAuthUser | null): UserDetails | null => {
	if (!u) return null;
	return {
		userId: u.userId,
		email: u.email || "",
		firstName: u.first_name || "",
		middleName: u.middle_name || "",
		lastName: u.last_name || "",
		hasNoLastName: !u.last_name,
		isVerified: true,
		phone: u.phone_number || "",
		phoneNumberVerified: Boolean(u.phone_number),
		role: u.user_type || "Student",
		createdAt: u.created_at,
		updatedAt: u.updated_at,
	};
};

// Holds the app-wide edvia-auth-service session state. Only AuthStateProvider calls this once.
export const useAuthState = () => {
	const [rawUser, setRawUser] = useState<EdviaAuthUser | null>(() => getCurrentSession().user);
	const [token, setToken] = useState<string | null>(() => getCurrentSession().accessToken);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let mounted = true;
		const unsub = subscribeAuthChange((snap) => {
			if (!mounted) return;
			setRawUser(snap.user);
			setToken(snap.accessToken);
		});

		void restoreSession().finally(() => {
			if (mounted) setLoading(false);
		});

		return () => {
			mounted = false;
			unsub();
		};
	}, []);

	const logout = useCallback(async () => {
		await edviaLogout();
	}, []);

	const setPendingVerification = useCallback((_isPending: boolean) => {
		// Kept for backwards compatibility with legacy auth helpers.
	}, []);

	const user = useMemo(() => toUserSummary(rawUser), [rawUser]);
	const userDetails = useMemo(() => toUserDetails(rawUser), [rawUser]);
	const isAnonymous = !rawUser;

	return useMemo(
		() => ({
			user,
			userDetails,
			loading,
			token,
			isAnonymous,
			emailVerified: !isAnonymous,
			isVerified: !isAnonymous,
			setPendingVerification,
			logout,
		}),
		[user, userDetails, loading, token, isAnonymous, setPendingVerification, logout],
	);
};

export type AuthState = ReturnType<typeof useAuthState>;

export const AuthContext = createContext<AuthState | null>(null);

export const useAuth = (): AuthState => {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error("useAuth must be used inside <AuthStateProvider>");
	}
	return context;
};
