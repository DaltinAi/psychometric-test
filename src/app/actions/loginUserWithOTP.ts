"use server";

import authAdmin from "@/firebase/admin";

type UserDetails = {
	uid: string;
};

export async function createCustomTokenWithUserId(userDetails: UserDetails) {
	const { uid } = userDetails;

	if (!uid) {
		return { error: "Missing required fields." };
	}

	try {
		// ===== STEP 2: Create a customToken FOR THIS SPECIFIC USER =====
		// const customTokenForUser = await authAdmin.createCustomToken(uid);

		// ===== STEP 2: Create a customToken FOR THIS SPECIFIC USER (with 15-min expiry) =====
		const fiveMinutesInSeconds = 60 * 15;
		const expirationTime = Math.floor(Date.now() / 1000) + fiveMinutesInSeconds; // 15 minutes
		const customTokenForUser = await authAdmin.createCustomToken(uid, {
			expAt: expirationTime,
		});

		// ===== STEP 3: Exchange THIS customToken for an idToken =====
		const apiKey = process.env.NEXT_PUBLIC_API_KEY;
		const exchangeUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${apiKey}`;
		const exchangeResponse = await fetch(exchangeUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				token: customTokenForUser,
				returnSecureToken: true,
			}),
		});

		const authData = await exchangeResponse.json();

		if (!exchangeResponse.ok || !authData.idToken) {
			throw new Error("Failed to exchange custom token for an ID token.");
		}

		// ===== The rest of your code can now proceed =====

		// Return the customToken so the client can log in
		return {
			success: true,
			customToken: customTokenForUser,
		};
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
	} catch (error: any) {
		return { error: error.message };
	}
}
