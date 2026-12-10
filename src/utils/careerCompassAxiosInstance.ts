import { getFirebaseAuthToken } from "@/utils/firebaseSession";
import { careerCompassMockAdapter } from "@/utils/careerCompassMock";
import axios, { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from "axios";

// Career Compass API. Same Firebase ID token as utils/axiosInstance.ts (main Edvia API).
// Defaults to /api/v1 on this site, which next.config.ts proxies to COMPASS_URL.
const apiHost = process.env.NEXT_PUBLIC_COMPASS_API_HOST || "";
const defaultApiVersion = "v1";

// The Career Compass backend is not ready yet: answer every call with dummy data
// (utils/careerCompassMock.ts) unless NEXT_PUBLIC_COMPASS_USE_MOCK=false.
export const USE_CAREER_COMPASS_MOCK = process.env.NEXT_PUBLIC_COMPASS_USE_MOCK !== "false";

const careerCompassAxiosInstance: AxiosInstance = axios.create({
	baseURL: `${apiHost}/api/${defaultApiVersion}`,
	...(USE_CAREER_COMPASS_MOCK ? { adapter: careerCompassMockAdapter } : {}),
});

// ─── Request Interceptor ──────────────────────────────────────────────────────

careerCompassAxiosInstance.interceptors.request.use(
	async (config: InternalAxiosRequestConfig): Promise<InternalAxiosRequestConfig> => {
		try {
			const token = USE_CAREER_COMPASS_MOCK ? null : await getFirebaseAuthToken();

			if (token) {
				config.headers.Authorization = `Bearer ${token}`;
			}
			config.headers["Content-Type"] = "application/json";

			return config;
		} catch (error) {
			console.error("Error getting auth token:", error);
			return Promise.reject(error);
		}
	},
	(error: AxiosError) => Promise.reject(error),
);

// ─── Response Interceptor ─────────────────────────────────────────────────────

careerCompassAxiosInstance.interceptors.response.use(
	(response: AxiosResponse): AxiosResponse => response,
	(error: AxiosError) => Promise.reject(error),
);

// ─── Errors ───────────────────────────────────────────────────────────────────

export type CareerCompassError = { status: number; message: string; code?: string };

/** The API's { error: { message, code } } body, for rejectWithValue. */
export const getCareerCompassError = (error: unknown): CareerCompassError => {
	const err = error as AxiosError<{ error?: { message?: string; code?: string } }>;
	if (!err?.response) {
		return { status: 0, message: "We could not reach the server. Please check your internet and try again." };
	}
	return {
		status: err.response.status,
		message: err.response.data?.error?.message || "Something went wrong.",
		code: err.response.data?.error?.code,
	};
};

export default careerCompassAxiosInstance;
