"use client";

import { auth, db } from "@/firebase/firebase";
import useToastNotification from "@/hook/useToastNotification";
import { getStoredTrackingParams } from "@/utils/utmTracker";
import { registerUser } from "@/store/feature/user/userApi";
import { useAppDispatch } from "@/store/hooks";
import { allowedDomains } from "@/utils/Constants";
import {
	getGoogleAuthErrorMessage,
	getGoogleRedirectResult,
} from "@/utils/googleAuth";
import { deleteUser, signOut, type UserCredential } from "firebase/auth";
import { deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import AuthFlow, { type AuthFlowMode } from "./AuthFlow";

// Site-wide sign-in: renders AuthFlow, and still finishes any pending Google redirect sign-in.
const CommonAuth = ({
	setShow,
	onClose,
	compact = false,
	mode,
	initialTab = "login",
}: {
	// Called with false once the user is signed in
	setShow?: React.Dispatch<React.SetStateAction<boolean>>;
	// Called when the sheet is dismissed without signing in (defaults to setShow(false))
	onClose?: () => void;
	// Small card (inline) instead of the popup / bottom sheet
	compact?: boolean;
	// Overrides the layout; the /auth page uses "page"
	mode?: AuthFlowMode;
	initialTab?: "login" | "signup";
}) => {
	const router = useRouter();
	const currentPath = usePathname();
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	// Google sign-in errors surface as toasts (the Google button itself is not shown)
	const setError = (message: string | null) => {
		if (message) showToast(message, "error");
	};

	const isAllowedEmail = (email: string): boolean => {
		const domain = email.split("@")[1]?.toLowerCase();
		return domain ? allowedDomains.includes(domain) : false;
	};

	const finalizeGoogleSignIn = async (result: UserCredential | null) => {
		const user = result?.user;

		if (!user) {
			return;
		}

		const email = user.email ?? "";
		if (!email) {
			await signOut(auth);
			setError(
				"Google account email is unavailable; please try another account.",
			);
			return;
		}

		if (!isAllowedEmail(email)) {
			await signOut(auth);
			setError(
				"Please use an email address from Gmail, Outlook, Microsoft, Hotmail, or ProtonMail.",
			);
			return;
		}

		const userRef = doc(db, "users", user.uid);
		const userSnap = await getDoc(userRef);

		if (!userSnap.exists()) {
			const trackingParams = getStoredTrackingParams();
			const userDetails = {
				firstName: user.displayName?.split(" ")[0] ?? "",
				lastName: user.displayName?.split(" ")[1] ?? null,
				middleName: null,
				email: user.email ?? "",
				isVerified: true,
				phone: user.phoneNumber ?? null,
				phoneNumberVerified: false,
				userId: user.uid,
				...trackingParams,
				source: trackingParams.utm_campaign || trackingParams.source || null,
			};

			await setDoc(userRef, { ...userDetails, role: "student" });

			try {
				await dispatch(registerUser(userDetails)).unwrap();
			} catch (err) {
				try {
					await deleteDoc(doc(db, "users", user.uid));
					await deleteUser(user);
				} catch (cleanupError) {
					console.error("Cleanup error:", cleanupError);
				}
				console.error("Backend registration failed:", err);
				showToast("Registration failed. Please try again.", "error");
				return;
			}
		}

		localStorage.setItem("userDetails", JSON.stringify(user.uid));
		document.body.classList.remove("!overflow-hidden");
		setShow?.(false);

		if (currentPath === "/auth") {
			router.push("/");
		}
	};

	useEffect(() => {
		let isMounted = true;

		const processRedirectResult = async () => {
			try {
				const result = await getGoogleRedirectResult(auth);
				if (!isMounted || !result) return;

				await finalizeGoogleSignIn(result);
			} catch (err) {
				if (!isMounted) return;

				const message = getGoogleAuthErrorMessage(err);
				setError(message);
				console.error("Google redirect sign-in error:", err);
			}
		};

		processRedirectResult();

		return () => {
			isMounted = false;
		};
	}, [currentPath, router, setShow]);

	return (
		<AuthFlow
			onClose={onClose ?? (() => setShow?.(false))}
			onSuccess={() => setShow?.(false)}
			mode={mode ?? (compact ? "inline" : "sheet")}
			variant="course"
			initialTab={initialTab}
		/>
	);
};

export default CommonAuth;
