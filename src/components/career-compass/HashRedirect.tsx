"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export const INVITE_CODE_STORAGE_KEY = "edvia_invite_school_code";

// Maps legacy hash links (e.g. /#/consent/<token>) and persists school invite ?code= across sign-up.
export default function HashRedirect() {
	const router = useRouter();
	useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		const code = params.get("code")?.trim();
		if (code) {
			window.sessionStorage.setItem(INVITE_CODE_STORAGE_KEY, code.toUpperCase());
		}

		const hash = window.location.hash;
		if (!hash.startsWith("#/") || hash.length <= 2) return;
		const path = hash.slice(1).replace(/^\/consent\/([^/?]+)/, "/guardian/$1");
		router.replace(path);
	}, [router]);
	return null;
}
