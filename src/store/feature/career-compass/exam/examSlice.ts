import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { AnswerMap, Attempt, ExamOverview, Loose } from "@/store/types/careerCompassTypes";
import type { CareerCompassError } from "@/utils/careerCompassAxiosInstance";
import { resetCareerCompass } from "../profile/profileSlice";
import { getAttempt, getAttempts, getExamOverview, startSitting } from "./examApi";

interface ExamState {
	overview: ExamOverview | null;
	attempts: Attempt[] | null;
	attempt: Attempt | null;
	attemptLoading: boolean;
	/** The sitting being answered: its questions, flattened, and timing from the server. */
	activeSession: {
		attemptId: string;
		sitting: Loose;
		items: Loose[];
		serverTime: string;
		deadline: string | null;
	} | null;
	answers: AnswerMap;
	currentIndex: number;
	error: CareerCompassError | null;
}

const initialState: ExamState = {
	overview: null,
	attempts: null,
	attempt: null,
	attemptLoading: false,
	activeSession: null,
	answers: {},
	currentIndex: 0,
	error: null,
};

const examSlice = createSlice({
	name: "careerCompassExam",
	initialState,
	reducers: {
		setAnswer: (state, action: PayloadAction<{ itemId: string; a: number; ms?: number }>) => {
			const { itemId, a, ms } = action.payload;
			state.answers[itemId] = { a, ms };
		},
		setCurrentIndex: (state, action: PayloadAction<number>) => {
			const max = (state.activeSession?.items.length ?? 1) - 1;
			state.currentIndex = Math.max(0, Math.min(max, action.payload));
		},
		resetActiveSession: (state) => {
			state.activeSession = null;
			state.answers = {};
			state.currentIndex = 0;
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(resetCareerCompass, (state) => ({ ...initialState, overview: state.overview }))
			.addCase(getExamOverview.fulfilled, (state, action) => {
				state.overview = action.payload;
			})
			.addCase(getExamOverview.rejected, (state, action) => {
				state.error = action.payload ?? null;
			})
			.addCase(getAttempts.pending, (state) => {
				state.attempts = null;
			})
			.addCase(getAttempts.fulfilled, (state, action) => {
				state.attempts = action.payload.attempts;
			})
			.addCase(getAttempts.rejected, (state, action) => {
				state.error = action.payload ?? null;
			})
			.addCase(getAttempt.pending, (state) => {
				state.attemptLoading = true;
				state.error = null;
			})
			.addCase(getAttempt.fulfilled, (state, action) => {
				state.attemptLoading = false;
				state.attempt = action.payload;
			})
			.addCase(getAttempt.rejected, (state, action) => {
				state.attemptLoading = false;
				state.error = action.payload ?? null;
			})
			.addCase(startSitting.fulfilled, (state, action) => {
				const data = action.payload;
				const items = data.sections.flatMap((sec: Loose) => sec.items.map((it: Loose) => ({ ...it, _sec: sec.name })));
				const answers: AnswerMap = {};
				items.forEach((it: Loose) => {
					if (it.answer != null) answers[it.id] = { a: it.answer };
				});
				state.activeSession = {
					attemptId: action.meta.arg.attemptId,
					sitting: data.sitting,
					items,
					serverTime: data.sitting.serverTime,
					deadline: data.sitting.deadline ?? null,
				};
				state.answers = answers;
				// Resume at the first unanswered question.
				state.currentIndex = Math.max(
					0,
					items.findIndex((it: Loose) => it.answer == null),
				);
			});
	},
});

export const { setAnswer, setCurrentIndex, resetActiveSession } = examSlice.actions;
export default examSlice.reducer;
