import { createAsyncThunk } from "@reduxjs/toolkit";
import careerCompassAxiosInstance, {
	CareerCompassError,
	getCareerCompassError,
} from "@/utils/careerCompassAxiosInstance";
import type { Loose } from "@/store/types/careerCompassTypes";

export const getLeads = createAsyncThunk<{ leads: Loose[] }, void, { rejectValue: CareerCompassError }>(
	"careerCompass/counsellor/getLeads",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/counsellor/leads");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const getLead = createAsyncThunk<Loose, string, { rejectValue: CareerCompassError }>(
	"careerCompass/counsellor/getLead",
	async (leadId, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get(`/counsellor/leads/${leadId}`);
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const updateLeadStatus = createAsyncThunk<
	Loose,
	{ leadId: string; status: string },
	{ rejectValue: CareerCompassError }
>("careerCompass/counsellor/updateLeadStatus", async ({ leadId, status }, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post(`/counsellor/leads/${leadId}`, { status });
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});
