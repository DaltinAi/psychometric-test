import { createAsyncThunk } from "@reduxjs/toolkit";
import careerCompassAxiosInstance, {
	CareerCompassError,
	getCareerCompassError,
} from "@/utils/careerCompassAxiosInstance";
import type { Loose } from "@/store/types/careerCompassTypes";

export const getSchool = createAsyncThunk<{ school: Loose }, void, { rejectValue: CareerCompassError }>(
	"careerCompass/school/getSchool",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/schools/me");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const getSchoolDashboard = createAsyncThunk<Loose, void, { rejectValue: CareerCompassError }>(
	"careerCompass/school/getSchoolDashboard",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/schools/me/dashboard");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const signConsentAttestation = createAsyncThunk<
	Loose,
	{ signedBy: string; designation: string; documentRef: string; date: string; acknowledge: boolean },
	{ rejectValue: CareerCompassError }
>("careerCompass/school/signConsentAttestation", async (payload, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post("/schools/me/consent-attestation", payload);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const createStudentCodes = createAsyncThunk<
	{ count: number; codes: string[] },
	{ count: number; stream?: string },
	{ rejectValue: CareerCompassError }
>("careerCompass/school/createStudentCodes", async (payload, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post("/schools/me/tokens", payload);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const getStudentListCsv = createAsyncThunk<string, void, { rejectValue: CareerCompassError }>(
	"careerCompass/school/getStudentListCsv",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/schools/me/students", {
				params: { format: "csv" },
				responseType: "text",
			});
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);
