import { createSlice } from "@reduxjs/toolkit";
import type { Loose } from "@/store/types/careerCompassTypes";
import type { CareerCompassError } from "@/utils/careerCompassAxiosInstance";
import { resetCareerCompass } from "../profile/profileSlice";
import { getConsentStatus, getConsentText, getGuardianRequest } from "./consentApi";

interface ConsentState {
	text: Loose | null;
	status: string | null;
	guardianRequest: Loose | null;
	loading: boolean;
	error: CareerCompassError | null;
}

const initialState: ConsentState = { text: null, status: null, guardianRequest: null, loading: false, error: null };

const consentSlice = createSlice({
	name: "careerCompassConsent",
	initialState,
	reducers: {},
	extraReducers: (builder) => {
		builder
			.addCase(resetCareerCompass, (state) => {
				state.status = null;
			})
			.addCase(getConsentText.fulfilled, (state, action) => {
				state.text = action.payload;
			})
			.addCase(getConsentText.rejected, (state, action) => {
				state.error = action.payload ?? null;
			})
			.addCase(getConsentStatus.pending, (state) => {
				state.status = null;
				state.error = null;
			})
			.addCase(getConsentStatus.fulfilled, (state, action) => {
				state.status = action.payload.status;
			})
			.addCase(getConsentStatus.rejected, (state, action) => {
				state.error = action.payload ?? null;
			})
			.addCase(getGuardianRequest.pending, (state) => {
				state.loading = true;
				state.guardianRequest = null;
				state.error = null;
			})
			.addCase(getGuardianRequest.fulfilled, (state, action) => {
				state.loading = false;
				state.guardianRequest = action.payload;
			})
			.addCase(getGuardianRequest.rejected, (state, action) => {
				state.loading = false;
				state.error = action.payload ?? null;
			});
	},
});

export default consentSlice.reducer;
