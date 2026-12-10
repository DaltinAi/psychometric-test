"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

// The API still sends old hash links (e.g. /#/consent/<token> to parents); map them to real routes.
export default function HashRedirect() {
	const router = useRouter();
	useEffect(() => {
		const hash = window.location.hash;
		if (!hash.startsWith("#/") || hash.length <= 2) return;
		const path = hash.slice(1).replace(/^\/consent\/([^/?]+)/, "/guardian/$1");
		router.replace(path);
	}, [router]);
	return null;
}
