"use server";

import authAdmin, { dbAdmin } from "@/firebase/admin";

type UserDetails = {
	firstName: string;
	lastName: string | null;
	middleName: string | null;
	phone: string;
	email?: string | null;
	source?: string | null;
	platform?: string | null;
	utm_source?: string | null;
	utm_medium?: string | null;
	utm_campaign?: string | null;
	utm_term?: string | null;
	utm_content?: string | null;
	campaign_id?: string | null;
	campaign_type?: string | null;
	ad_id?: string | null;
};

export async function registerUserWithOTP(userDetails: UserDetails) {
	const { firstName, lastName, middleName, phone, email } = userDetails;

	if (!phone || !firstName) {
		return { error: "Missing required fields." };
	}

	let uid: string | null = null;

	try {
		// STEP 1: Create Firebase User
		const userRecord = await authAdmin.createUser({
			phoneNumber: phone,
			...(email ? { email: email.trim() } : {}),
			displayName: `${firstName ?? ""} ${middleName ?? ""} ${lastName ?? ""}`.trim(),
		});

		uid = userRecord.uid;

		// STEP 2: Create custom token (15 min expiry)
		const fifteenMinutesInSeconds = 60 * 15;
		const expirationTime = Math.floor(Date.now() / 1000) + fifteenMinutesInSeconds;

		const customTokenForUser = await authAdmin.createCustomToken(uid, {
			expAt: expirationTime,
		});

		// STEP 3: Exchange custom token for ID token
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

		const idToken = authData.idToken;

		const userRegisterDetails = {
			userId: uid,
			firstName,
			lastName,
			middleName,
			phone,
			email: email?.trim() || null,
			phoneNumberVerified: true,
			source: userDetails.source || null,
			platform: userDetails.platform || null,
			utm_source: userDetails.utm_source || null,
			utm_medium: userDetails.utm_medium || null,
			utm_campaign: userDetails.utm_campaign || null,
			utm_term: userDetails.utm_term || null,
			utm_content: userDetails.utm_content || null,
			campaign_id: userDetails.campaign_id || null,
			campaign_type: userDetails.campaign_type || null,
			ad_id: userDetails.ad_id || null,
		};

		await dbAdmin
			.collection("users")
			.doc(uid)
			.set({
				...userRegisterDetails,
				role: "student",
				createdAt: new Date(),
				updatedAt: new Date(),
			});

		const apiUrl = `${
			process.env.NEXT_PUBLIC_PRODUCTION_HOST || process.env.NEXT_PUBLIC_DEVELOPMENT_HOST
		}/api/v1/students/register`;

		const apiResponse = await fetch(apiUrl, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${idToken}`,
			},
			body: JSON.stringify(userRegisterDetails),
		});

		if (!apiResponse.ok) {
			const errorData = await apiResponse.json();
			throw new Error(errorData.message || "Custom API registration failed.");
		}

		return {
			success: true,
			customToken: customTokenForUser,
			userDetails: userRegisterDetails,
		};
	} catch (error: any) {
		if (uid) {
			await authAdmin.deleteUser(uid);
			await dbAdmin
				.collection("users")
				.doc(uid)
				.delete()
				.catch((e) => console.error("Rollback failed:", e));
		}

		return { error: error.message };
	}
}
