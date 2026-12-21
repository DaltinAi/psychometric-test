import { createSlice } from "@reduxjs/toolkit";
import type { Loose } from "@/store/types/careerCompassTypes";
import type { CareerCompassError } from "@/utils/careerCompassAxiosInstance";
import { resetCareerCompass } from "../profile/profileSlice";
import { getSchool, getSchoolDashboard } from "./schoolApi";

interface SchoolState {
	school: Loose | null;
	dashboard: Loose | null;
	error: CareerCompassError | null;
	// True when the signed-in user has no approved school yet (403 from /schools/me).
	noSchool: boolean;
}

const initialState: SchoolState = { school: null, dashboard: null, error: null, noSchool: false };

const isNoSchool = (error?: CareerCompassError) => error?.status === 403;

const schoolSlice = createSlice({
	name: "careerCompassSchool",
	initialState,
	reducers: {},
	extraReducers: (builder) => {
		builder
			.addCase(resetCareerCompass, () => initialState)
			.addCase(getSchool.fulfilled, (state, action) => {
				state.school = action.payload.school;
				state.noSchool = false;
				state.error = null;
			})
			.addCase(getSchool.rejected, (state, action) => {
				if (isNoSchool(action.payload)) state.noSchool = true;
				else state.error = action.payload ?? null;
			})
			.addCase(getSchoolDashboard.fulfilled, (state, action) => {
				state.dashboard = action.payload;
			})
			.addCase(getSchoolDashboard.rejected, (state, action) => {
				if (!isNoSchool(action.payload)) state.error = action.payload ?? null;
			});
	},
});

export default schoolSlice.reducer;
