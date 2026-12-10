"use client";

import dynamic from "next/dynamic";
import { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { closeAuthModal, openAuthModal } from "@/store/feature/common/commonSlice";
import { useAuth } from "@/hook/useAuth";

const CommonAuth = dynamic(() => import("@/components/auth/CommonAuth"), {
	ssr: false,
});

function AuthUrlParamHandler() {
	const searchParams = useSearchParams();
	const dispatch = useAppDispatch();
	const { user, isAnonymous, loading } = useAuth();

	useEffect(() => {
		if (typeof window === "undefined" || loading) return;

		const authParam = searchParams.get("auth");
		if (authParam === "true") {
			// Clean the URL param immediately so it doesn't linger or re-trigger
			const url = new URL(window.location.href);
			url.searchParams.delete("auth");
			window.history.replaceState(
				{},
				"",
				url.pathname + (url.search ? url.search : "") + url.hash,
			);

			// ONLY open the modal if the user is NOT logged in
			const isAuthenticated = !loading && Boolean(user && !isAnonymous);
			if (!isAuthenticated) {
				dispatch(openAuthModal({ tab: "login" }));
			}
		}
	}, [searchParams, user, isAnonymous, loading, dispatch]);

	return null;
}

export default function GlobalAuthModal() {
	const dispatch = useAppDispatch();
	const { isAuthModalOpen, authModalTab } = useAppSelector(
		(state) => state.common,
	);
	const { user, isAnonymous, loading } = useAuth();

	// If user is already logged in, ensure auth modal is automatically closed
	useEffect(() => {
		if (!loading && user && !isAnonymous && isAuthModalOpen) {
			dispatch(closeAuthModal());
		}
	}, [loading, user, isAnonymous, isAuthModalOpen, dispatch]);

	return (
		<>
			<Suspense fallback={null}>
				<AuthUrlParamHandler />
			</Suspense>

			{isAuthModalOpen && (
				<CommonAuth
					onClose={() => dispatch(closeAuthModal())}
					setShow={(val) => {
						if (!val) dispatch(closeAuthModal());
					}}
					initialTab={authModalTab}
				/>
			)}
		</>
	);
}
