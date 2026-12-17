import { createAction, createSlice } from "@reduxjs/toolkit";
import type { Loose, Me } from "@/store/types/careerCompassTypes";
import type { CareerCompassError } from "@/utils/careerCompassAxiosInstance";
import { createProfile, getMe, getToday } from "./profileApi";

/** Clears every Career Compass slice (dispatched when the edvia-auth-service user signs out or changes). */
export const resetCareerCompass = createAction("careerCompass/reset");

interface ProfileState {
	me: Me | null;
	meLoading: boolean;
	/** Signed in to Edvia but no Career Compass profile yet (GET /me returns 404). */
	profileMissing: boolean;
	today: Loose | null;
	todayLoading: boolean;
	error: CareerCompassError | null;
}

const initialState: ProfileState = {
	me: null,
	meLoading: false,
	profileMissing: false,
	today: null,
	todayLoading: false,
	error: null,
};

const profileSlice = createSlice({
	name: "careerCompassProfile",
	initialState,
	reducers: {},
	extraReducers: (builder) => {
		builder
			.addCase(resetCareerCompass, () => initialState)
			.addCase(getMe.pending, (state) => {
				state.meLoading = true;
				state.error = null;
			})
			.addCase(getMe.fulfilled, (state, action) => {
				state.meLoading = false;
				state.me = action.payload;
				state.profileMissing = false;
			})
			.addCase(getMe.rejected, (state, action) => {
				state.meLoading = false;
				state.me = null;
				if (action.payload?.status === 404) state.profileMissing = true;
				else state.error = action.payload ?? null;
			})
			.addCase(createProfile.fulfilled, (state) => {
				state.profileMissing = false;
			})
			.addCase(getToday.pending, (state) => {
				state.todayLoading = true;
				state.error = null;
			})
			.addCase(getToday.fulfilled, (state, action) => {
				state.todayLoading = false;
				state.today = action.payload;
			})
			.addCase(getToday.rejected, (state, action) => {
				state.todayLoading = false;
				state.error = action.payload ?? null;
			});
	},
});

export default profileSlice.reducer;
