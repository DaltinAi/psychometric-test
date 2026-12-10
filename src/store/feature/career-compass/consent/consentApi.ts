import { createAsyncThunk } from "@reduxjs/toolkit";
import careerCompassAxiosInstance, {
	CareerCompassError,
	getCareerCompassError,
} from "@/utils/careerCompassAxiosInstance";
import type { Loose } from "@/store/types/careerCompassTypes";

export const getConsentText = createAsyncThunk<Loose, void, { rejectValue: CareerCompassError }>(
	"careerCompass/consent/getConsentText",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/consent/text");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const getConsentStatus = createAsyncThunk<{ status: string }, void, { rejectValue: CareerCompassError }>(
	"careerCompass/consent/getConsentStatus",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/consent/status");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const sendGuardianRequest = createAsyncThunk<
	{ message: string; devLink?: string },
	{ guardianName: string; guardianPhone?: string; guardianEmail?: string },
	{ rejectValue: CareerCompassError }
>("careerCompass/consent/sendGuardianRequest", async (payload, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post("/consent/guardian-request", payload);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

/** Guardian page (opened from the consent link, no sign-in). */
export const getGuardianRequest = createAsyncThunk<Loose, string, { rejectValue: CareerCompassError }>(
	"careerCompass/consent/getGuardianRequest",
	async (token, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get(`/consent/guardian/${token}`);
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const answerGuardianRequest = createAsyncThunk<
	{ message: string },
	{
		token: string;
		guardianName: string;
		relation: string;
		accept: boolean;
		confirmAdult: boolean;
		shareWithSchool: boolean;
		counsellorAccess: boolean;
	},
	{ rejectValue: CareerCompassError }
>("careerCompass/consent/answerGuardianRequest", async ({ token, ...body }, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post(`/consent/guardian/${token}`, body);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const revokeGuardianConsent = createAsyncThunk<Loose, string, { rejectValue: CareerCompassError }>(
	"careerCompass/consent/revokeGuardianConsent",
	async (token, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.post(`/consent/guardian/${token}/revoke`, { deleteData: false });
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);
