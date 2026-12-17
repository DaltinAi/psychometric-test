import axios, { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { getAccessToken } from "@/utils/edviaAuthClient";

// Career Compass Go backend API (psychometric-test-backend).
// Defaults to /api/v1 on this site, which next.config.ts rewrites to COMPASS_URL.
// Set NEXT_PUBLIC_COMPASS_API_HOST to call a deployed backend directly.
export const COMPASS_API_HOST = (process.env.NEXT_PUBLIC_COMPASS_API_HOST || "").replace(/\/$/, "");
const defaultApiVersion = "v1";

type RetryableConfig = InternalAxiosRequestConfig & { _retriedAfter401?: boolean };

const careerCompassAxiosInstance: AxiosInstance = axios.create({
	baseURL: `${COMPASS_API_HOST}/api/${defaultApiVersion}`,
});

// ─── Request Interceptor ──────────────────────────────────────────────────────

careerCompassAxiosInstance.interceptors.request.use(
	async (config: InternalAxiosRequestConfig): Promise<InternalAxiosRequestConfig> => {
		const token = await getAccessToken();
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}
		if (!config.headers["Content-Type"]) {
			config.headers["Content-Type"] = "application/json";
		}
		return config;
	},
	(error: AxiosError) => Promise.reject(error),
);

// ─── Response Interceptor ─────────────────────────────────────────────────────

careerCompassAxiosInstance.interceptors.response.use(
	(response: AxiosResponse): AxiosResponse => response,
	async (error: AxiosError) => {
		const original = error.config as RetryableConfig | undefined;
		if (error.response?.status === 401 && original && !original._retriedAfter401) {
			original._retriedAfter401 = true;
			const freshToken = await getAccessToken({ forceRefresh: true });
			if (freshToken) {
				original.headers.Authorization = `Bearer ${freshToken}`;
				return careerCompassAxiosInstance(original);
			}
		}
		return Promise.reject(error);
	},
);

// ─── Errors ───────────────────────────────────────────────────────────────────

export type CareerCompassError = { status: number; message: string; code?: string };

/** Resolves relative API URLs (e.g. printable report links) against COMPASS_API_HOST when configured. */
export const resolveCompassUrl = (pathOrUrl: string): string => {
	if (!pathOrUrl) return pathOrUrl;
	if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
	return COMPASS_API_HOST ? `${COMPASS_API_HOST}${pathOrUrl}` : pathOrUrl;
};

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
