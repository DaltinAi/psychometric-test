import { createAsyncThunk } from "@reduxjs/toolkit";
import careerCompassAxiosInstance, {
	CareerCompassError,
	getCareerCompassError,
} from "@/utils/careerCompassAxiosInstance";
import type { Loose, Me } from "@/store/types/careerCompassTypes";

export const getMe = createAsyncThunk<Me, void, { rejectValue: CareerCompassError }>(
	"careerCompass/profile/getMe",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/me");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

/** First visit: create the Career Compass profile for the signed-in Edvia user. */
export const createProfile = createAsyncThunk<
	Loose,
	{
		name: string;
		email?: string;
		dateOfBirth: string;
		classLevel: number;
		stream: string;
		gradeYear?: string;
		phone?: string;
		institutionName?: string;
		fatherName?: string;
		fatherContact?: string;
		schoolToken?: string;
		acceptTerms: boolean;
	},
	{ rejectValue: CareerCompassError }
>("careerCompass/profile/createProfile", async (payload, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post("/me/profile", payload);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const getToday = createAsyncThunk<Loose, void, { rejectValue: CareerCompassError }>(
	"careerCompass/profile/getToday",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/me/today");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const exportMyData = createAsyncThunk<Loose, void, { rejectValue: CareerCompassError }>(
	"careerCompass/profile/exportMyData",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/me/export");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

/** Deletes the Career Compass profile, answers and reports (not the Edvia account). */
export const deleteAccount = createAsyncThunk<Loose, void, { rejectValue: CareerCompassError }>(
	"careerCompass/profile/deleteAccount",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.delete("/me");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const redeemSchoolCode = createAsyncThunk<Loose, { code: string }, { rejectValue: CareerCompassError }>(
	"careerCompass/profile/redeemSchoolCode",
	async (payload, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.post("/tokens/redeem", payload);
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const requestCounsellorCall = createAsyncThunk<
	{ message: string },
	{ phone?: string; topic: string },
	{ rejectValue: CareerCompassError }
>("careerCompass/profile/requestCounsellorCall", async (payload, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post("/handoff", payload);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});
