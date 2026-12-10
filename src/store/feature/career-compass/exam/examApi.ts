import { createAsyncThunk } from "@reduxjs/toolkit";
import careerCompassAxiosInstance, {
	CareerCompassError,
	getCareerCompassError,
} from "@/utils/careerCompassAxiosInstance";
import type { AnswerMap, Attempt, ExamOverview, Loose } from "@/store/types/careerCompassTypes";

export const getExamOverview = createAsyncThunk<ExamOverview, void, { rejectValue: CareerCompassError }>(
	"careerCompass/exam/getExamOverview",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/exam/overview");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const getAttempts = createAsyncThunk<{ attempts: Attempt[] }, void, { rejectValue: CareerCompassError }>(
	"careerCompass/exam/getAttempts",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/exam/attempts");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const createAttempt = createAsyncThunk<Attempt, { kind: string }, { rejectValue: CareerCompassError }>(
	"careerCompass/exam/createAttempt",
	async (payload, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.post("/exam/attempts", payload);
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const getAttempt = createAsyncThunk<Attempt, string, { rejectValue: CareerCompassError }>(
	"careerCompass/exam/getAttempt",
	async (attemptId, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get(`/exam/attempts/${attemptId}`);
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

/** Starts (or resumes) a sitting; returns its questions and the server deadline. */
export const startSitting = createAsyncThunk<
	Loose,
	{ attemptId: string; sittingId: number },
	{ rejectValue: CareerCompassError }
>("careerCompass/exam/startSitting", async ({ attemptId, sittingId }, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post(`/exam/attempts/${attemptId}/sittings/${sittingId}/start`, {});
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const saveResponses = createAsyncThunk<
	Loose,
	{ attemptId: string; answers: AnswerMap },
	{ rejectValue: CareerCompassError }
>("careerCompass/exam/saveResponses", async ({ attemptId, answers }, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.put(`/exam/attempts/${attemptId}/responses`, { answers });
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const submitSitting = createAsyncThunk<
	Loose,
	{ attemptId: string; sittingId: number },
	{ rejectValue: CareerCompassError }
>("careerCompass/exam/submitSitting", async ({ attemptId, sittingId }, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post(`/exam/attempts/${attemptId}/sittings/${sittingId}/submit`, {});
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const saveAcademicDetails = createAsyncThunk<
	Loose,
	{ attemptId: string; pcbPercent?: string; neetMock?: string; budget?: string },
	{ rejectValue: CareerCompassError }
>("careerCompass/exam/saveAcademicDetails", async ({ attemptId, ...body }, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.put(`/exam/attempts/${attemptId}/academic`, body);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const finishAttempt = createAsyncThunk<Loose, string, { rejectValue: CareerCompassError }>(
	"careerCompass/exam/finishAttempt",
	async (attemptId, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.post(`/exam/attempts/${attemptId}/finish`, {});
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);
