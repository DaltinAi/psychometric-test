"use client";
import { useEffect } from "react";
import useToastNotification from "@/hook/useToastNotification";

/** Shows an API error as a toast (instead of on the page), once per error. */
export default function useErrorToast(error: { message?: string } | null | undefined) {
	const { showToast } = useToastNotification();
	useEffect(() => {
		if (error) showToast(error.message || "Something went wrong. Please try again.", "error");
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [error]);
}
