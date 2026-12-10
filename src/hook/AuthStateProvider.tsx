"use client";

import { AuthContext, useAuthState } from "@/hook/useAuth";

// Runs the Firebase auth subscription once for the whole app.
// Components read the same state through useAuth().
export function AuthStateProvider({ children }: { children: React.ReactNode }) {
	const authState = useAuthState();

	return (
		<AuthContext.Provider value={authState}>{children}</AuthContext.Provider>
	);
}
