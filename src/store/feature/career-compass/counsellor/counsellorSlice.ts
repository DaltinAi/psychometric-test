import { createSlice } from "@reduxjs/toolkit";
import type { Loose } from "@/store/types/careerCompassTypes";
import type { CareerCompassError } from "@/utils/careerCompassAxiosInstance";
import { resetCareerCompass } from "../profile/profileSlice";
import { getLead, getLeads } from "./counsellorApi";

interface CounsellorState {
	leads: Loose[] | null;
	leadDetail: Loose | null;
	error: CareerCompassError | null;
}

const initialState: CounsellorState = { leads: null, leadDetail: null, error: null };

const counsellorSlice = createSlice({
	name: "careerCompassCounsellor",
	initialState,
	reducers: {
		clearLeadDetail: (state) => {
			state.leadDetail = null;
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(resetCareerCompass, () => initialState)
			.addCase(getLeads.fulfilled, (state, action) => {
				state.leads = action.payload.leads;
			})
			.addCase(getLeads.rejected, (state, action) => {
				state.error = action.payload ?? null;
			})
			.addCase(getLead.fulfilled, (state, action) => {
				state.leadDetail = action.payload;
			});
	},
});

export const { clearLeadDetail } = counsellorSlice.actions;
export default counsellorSlice.reducer;
