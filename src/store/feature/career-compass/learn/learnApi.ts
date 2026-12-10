import { createAsyncThunk } from "@reduxjs/toolkit";
import careerCompassAxiosInstance, {
	CareerCompassError,
	getCareerCompassError,
} from "@/utils/careerCompassAxiosInstance";
import type { Loose } from "@/store/types/careerCompassTypes";

export const getRecommendations = createAsyncThunk<{ gaps: Loose[] }, void, { rejectValue: CareerCompassError }>(
	"careerCompass/learn/getRecommendations",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/me/recommendations");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const getCourses = createAsyncThunk<{ courses: Loose[] }, void, { rejectValue: CareerCompassError }>(
	"careerCompass/learn/getCourses",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/courses");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const getCourse = createAsyncThunk<
	{ course: Loose; durations: Loose[] },
	string,
	{ rejectValue: CareerCompassError }
>("careerCompass/learn/getCourse", async (courseId, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.get(`/courses/${courseId}`);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const getEnrollments = createAsyncThunk<{ enrollments: Loose[] }, void, { rejectValue: CareerCompassError }>(
	"careerCompass/learn/getEnrollments",
	async (_, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get("/enrollments");
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

export const enrollCourse = createAsyncThunk<
	Loose,
	{ courseId: string; weeks?: number },
	{ rejectValue: CareerCompassError }
>("careerCompass/learn/enrollCourse", async (payload, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post("/enrollments", payload);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const getDayTask = createAsyncThunk<
	Loose,
	{ enrollmentId: string; day: string },
	{ rejectValue: CareerCompassError }
>("careerCompass/learn/getDayTask", async ({ enrollmentId, day }, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.get(`/enrollments/${enrollmentId}/days/${day}`);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const completeDay = createAsyncThunk<
	Loose,
	{ enrollmentId: string; day: string; answers: Record<string, number>; reflection?: string; habitRating?: number },
	{ rejectValue: CareerCompassError }
>("careerCompass/learn/completeDay", async ({ enrollmentId, day, ...body }, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.post(`/enrollments/${enrollmentId}/days/${day}/complete`, body);
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});
