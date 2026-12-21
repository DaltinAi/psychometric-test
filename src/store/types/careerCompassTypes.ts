/* eslint-disable @typescript-eslint/no-explicit-any */
// API payloads are typed loosely; see edvia-career-compass/docs/API.md for the full shapes.
export type Stream = { id: string; name: string; subjects: string; blurb?: string };
export type ExamOverview = { streams: Stream[]; class10?: Stream | null; forms: Record<string, any> };
export type Student = {
	id: string;
	name: string;
	email: string;
	classLevel: number;
	stream: string;
	consentStatus: string;
	entitlement: { plan: string };
};
export type Me = { student: Student };
export type Sitting = {
	id: number;
	name: string;
	intro: string;
	minutes: number;
	items: number;
	timed: boolean;
	status: string;
};
export type Attempt = { id: string; kind: string; stream: string; status: string; sittings: Sitting[] };
export type AnswerMap = Record<string, { a: number; ms?: number }>;
export type Role = "student" | "school" | "counsellor" | "admin" | null;
export type Loose = any;
