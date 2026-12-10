import { createSlice } from "@reduxjs/toolkit";
import type { Loose } from "@/store/types/careerCompassTypes";
import type { CareerCompassError } from "@/utils/careerCompassAxiosInstance";
import { resetCareerCompass } from "../profile/profileSlice";
import { getReport } from "./reportApi";

interface ReportState {
	report: Loose | null;
	/** True when the student has not finished an exam yet (API returns 404). */
	noReport: boolean;
	loading: boolean;
	error: CareerCompassError | null;
}

const initialState: ReportState = { report: null, noReport: false, loading: false, error: null };

const reportSlice = createSlice({
	name: "careerCompassReport",
	initialState,
	reducers: {},
	extraReducers: (builder) => {
		builder
			.addCase(resetCareerCompass, () => initialState)
			.addCase(getReport.pending, (state) => {
				state.loading = true;
				state.report = null;
				state.noReport = false;
				state.error = null;
			})
			.addCase(getReport.fulfilled, (state, action) => {
				state.loading = false;
				state.report = action.payload;
			})
			.addCase(getReport.rejected, (state, action) => {
				state.loading = false;
				if (action.payload?.status === 404) state.noReport = true;
				else state.error = action.payload ?? null;
			});
	},
});

export default reportSlice.reducer;
