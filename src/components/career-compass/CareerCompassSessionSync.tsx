"use client";
import { useEffect, useRef } from "react";
import { useAuth } from "@/hook/useAuth";
import { resetCareerCompass } from "@/store/feature/career-compass/profile/profileSlice";
import { getMe } from "@/store/feature/career-compass/profile/profileApi";
import { useAppDispatch } from "@/store/hooks";

// When the edvia-auth-service user changes (sign in, sign out, switch account), clear Career Compass
// data and load the new user's Career Compass profile.
export default function CareerCompassSessionSync() {
	const dispatch = useAppDispatch();
	const { user, isAnonymous, loading } = useAuth();
	const lastUid = useRef<string | null>(null);

	useEffect(() => {
		if (loading) return;
		const uid = user && !isAnonymous ? user.uid : null;
		if (uid === lastUid.current) return;
		lastUid.current = uid;
		dispatch(resetCareerCompass());
		if (uid) dispatch(getMe());
	}, [user, isAnonymous, loading, dispatch]);

	return null;
}
