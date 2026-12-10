import { createAsyncThunk } from "@reduxjs/toolkit";
import careerCompassAxiosInstance, {
	CareerCompassError,
	getCareerCompassError,
} from "@/utils/careerCompassAxiosInstance";
import type { Loose } from "@/store/types/careerCompassTypes";

/** Report for one attempt, or the student's latest report when no id is given. */
export const getReport = createAsyncThunk<Loose, string | undefined, { rejectValue: CareerCompassError }>(
	"careerCompass/report/getReport",
	async (attemptId, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get(attemptId ? `/exam/attempts/${attemptId}/report` : "/me/report");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const getReportLink = createAsyncThunk<{ url: string }, string, { rejectValue: CareerCompassError }>(
	"careerCompass/report/getReportLink",
	async (attemptId, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.post(`/exam/attempts/${attemptId}/report-link`, {});
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);
