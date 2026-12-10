import { createSlice } from "@reduxjs/toolkit";
import type { Loose } from "@/store/types/careerCompassTypes";
import type { CareerCompassError } from "@/utils/careerCompassAxiosInstance";
import { resetCareerCompass } from "../profile/profileSlice";
import { completeDay, getCourse, getCourses, getDayTask, getEnrollments, getRecommendations } from "./learnApi";

interface LearnState {
	recommendations: Loose[] | null;
	courses: Loose[] | null;
	enrollments: Loose[] | null;
	course: { course: Loose; durations: Loose[] } | null;
	dayTask: Loose | null;
	dayResult: Loose | null;
	error: CareerCompassError | null;
}

const initialState: LearnState = {
	recommendations: null,
	courses: null,
	enrollments: null,
	course: null,
	dayTask: null,
	dayResult: null,
	error: null,
};

const learnSlice = createSlice({
	name: "careerCompassLearn",
	initialState,
	reducers: {},
	extraReducers: (builder) => {
		builder
			.addCase(resetCareerCompass, (state) => ({ ...initialState, courses: state.courses }))
			.addCase(getRecommendations.fulfilled, (state, action) => {
				state.recommendations = action.payload.gaps ?? [];
			})
			.addCase(getRecommendations.rejected, (state) => {
				state.recommendations = [];
			})
			.addCase(getCourses.pending, (state) => {
				state.error = null;
			})
			.addCase(getCourses.fulfilled, (state, action) => {
				state.courses = action.payload.courses;
			})
			.addCase(getEnrollments.fulfilled, (state, action) => {
				state.enrollments = action.payload.enrollments;
			})
			.addCase(getCourse.pending, (state) => {
				state.course = null;
				state.error = null;
			})
			.addCase(getCourse.fulfilled, (state, action) => {
				state.course = action.payload;
			})
			.addCase(getDayTask.pending, (state) => {
				state.dayTask = null;
				state.dayResult = null;
				state.error = null;
			})
			.addCase(getDayTask.fulfilled, (state, action) => {
				state.dayTask = action.payload;
			})
			.addCase(completeDay.fulfilled, (state, action) => {
				state.dayResult = action.payload;
			})
			.addMatcher(
				(action) =>
					action.type.startsWith("careerCompass/learn/") &&
					action.type.endsWith("/rejected") &&
					!action.type.includes("completeDay") &&
					!action.type.includes("getRecommendations"),
				(state, action: { payload?: CareerCompassError }) => {
					if (action.payload) state.error = action.payload;
				},
			);
	},
});

export default learnSlice.reducer;
