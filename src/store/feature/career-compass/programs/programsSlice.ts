import { createSlice } from "@reduxjs/toolkit";
import type { Loose } from "@/store/types/careerCompassTypes";
import type { CareerCompassError } from "@/utils/careerCompassAxiosInstance";
import { resetCareerCompass } from "../profile/profileSlice";
import { getMyProgramMatch, getProgram, getPrograms } from "./programsApi";

interface ProgramsState {
	programs: Loose[] | null;
	categories: string[];
	program: Loose | null;
	myMatch: Loose | null;
	loading: boolean;
	error: CareerCompassError | null;
}

const initialState: ProgramsState = {
	programs: null,
	categories: [],
	program: null,
	myMatch: null,
	loading: false,
	error: null,
};

const programsSlice = createSlice({
	name: "careerCompassPrograms",
	initialState,
	reducers: {},
	extraReducers: (builder) => {
		builder
			.addCase(resetCareerCompass, (state) => {
				state.myMatch = null;
			})
			.addCase(getPrograms.pending, (state) => {
				state.loading = true;
				state.error = null;
			})
			.addCase(getPrograms.fulfilled, (state, action) => {
				state.loading = false;
				state.programs = action.payload.programs;
				state.categories = action.payload.categories;
			})
			.addCase(getPrograms.rejected, (state, action) => {
				state.loading = false;
				state.error = action.payload ?? null;
			})
			.addCase(getProgram.pending, (state) => {
				state.loading = true;
				state.program = null;
				state.myMatch = null;
				state.error = null;
			})
			.addCase(getProgram.fulfilled, (state, action) => {
				state.loading = false;
				state.program = action.payload.program;
			})
			.addCase(getProgram.rejected, (state, action) => {
				state.loading = false;
				state.error = action.payload ?? null;
			})
			.addCase(getMyProgramMatch.fulfilled, (state, action) => {
				state.myMatch = action.payload;
			})
			.addCase(getMyProgramMatch.rejected, (state) => {
				state.myMatch = null;
			});
	},
});

export default programsSlice.reducer;
