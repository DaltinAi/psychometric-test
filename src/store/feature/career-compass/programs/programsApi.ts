import { createAsyncThunk } from "@reduxjs/toolkit";
import careerCompassAxiosInstance, {
	CareerCompassError,
	getCareerCompassError,
} from "@/utils/careerCompassAxiosInstance";
import type { Loose } from "@/store/types/careerCompassTypes";

export const getPrograms = createAsyncThunk<
	{ programs: Loose[]; categories: string[] },
	string | undefined,
	{ rejectValue: CareerCompassError }
>("careerCompass/programs/getPrograms", async (stream, { rejectWithValue }) => {
	try {
		const res = await careerCompassAxiosInstance.get("/programs", { params: stream ? { stream } : {} });
		return res.data;
	} catch (error) {
		return rejectWithValue(getCareerCompassError(error));
	}
});

export const getProgram = createAsyncThunk<{ program: Loose }, string, { rejectValue: CareerCompassError }>(
	"careerCompass/programs/getProgram",
	async (programId, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get(`/programs/${programId}`);
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);

/** The signed-in student's fit for one program. */
export const getMyProgramMatch = createAsyncThunk<Loose, string, { rejectValue: CareerCompassError }>(
	"careerCompass/programs/getMyProgramMatch",
	async (programId, { rejectWithValue }) => {
		try {
			const res = await careerCompassAxiosInstance.get(`/me/programs/${programId}`);
			return res.data;
		} catch (error) {
			return rejectWithValue(getCareerCompassError(error));
		}
	},
);
