import { createSlice } from "@reduxjs/toolkit";
import type { Loose } from "@/store/types/careerCompassTypes";
import type { CareerCompassError } from "@/utils/careerCompassAxiosInstance";
import { resetCareerCompass } from "../profile/profileSlice";
import { getSchool, getSchoolDashboard } from "./schoolApi";

interface SchoolState {
	school: Loose | null;
	dashboard: Loose | null;
	error: CareerCompassError | null;
}

const initialState: SchoolState = { school: null, dashboard: null, error: null };

const schoolSlice = createSlice({
	name: "careerCompassSchool",
	initialState,
	reducers: {},
	extraReducers: (builder) => {
		builder
			.addCase(resetCareerCompass, () => initialState)
			.addCase(getSchool.fulfilled, (state, action) => {
				state.school = action.payload.school;
			})
			.addCase(getSchool.rejected, (state, action) => {
				state.error = action.payload ?? null;
			})
			.addCase(getSchoolDashboard.fulfilled, (state, action) => {
				state.dashboard = action.payload;
			})
			.addCase(getSchoolDashboard.rejected, (state, action) => {
				state.error = action.payload ?? null;
			});
	},
});

export default schoolSlice.reducer;
