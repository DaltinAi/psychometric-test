"use client";
import { useEffect, useState } from "react";

/** Query-string params, read on the client (avoids Suspense boundaries for useSearchParams). */
export function useQuery() {
	const [q, setQ] = useState<Record<string, string> | null>(null);
	useEffect(() => setQ(Object.fromEntries(new URLSearchParams(window.location.search))), []);
	return q;
}
