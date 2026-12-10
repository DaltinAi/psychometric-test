/* eslint-disable @typescript-eslint/no-explicit-any */
// Dummy Career Compass API, used while the real backend is not ready.
// Plugged into careerCompassAxiosInstance as an axios adapter, so the Redux thunks and pages are unchanged.
// Data in src/data/career-compass/ was captured from the real Career Compass engine.
// State (profile, attempts, answers, plans) is kept per browser in localStorage.
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import consentText from "@/data/career-compass/consentText.json";
import courseDetails from "@/data/career-compass/courseDetails.json";
import courses from "@/data/career-compass/courses.json";
import dayTasks from "@/data/career-compass/dayTasks.json";
import fullAttempt from "@/data/career-compass/fullAttempt.json";
import overview from "@/data/career-compass/overview.json";
import programDetails from "@/data/career-compass/programDetails.json";
import programMatches from "@/data/career-compass/programMatches.json";
import programs from "@/data/career-compass/programs.json";
import sampleAttempt from "@/data/career-compass/sampleAttempt.json";

type MockAttempt = {
	id: string;
	kind: "sample" | "full";
	stream: string;
	status: "in_progress" | "complete";
	createdAt: string;
	completedAt: string | null;
	sittings: { id: number; status: "ready" | "active" | "done"; startedAt: string | null; deadline: string | null }[];
	answers: Record<string, { a: number; ms?: number }>;
};
type MockEnrollment = { id: string; courseId: string; weeks: number; startDate: string; done: Record<number, string> };
type MockState = {
	student: any | null;
	consentStatus: string;
	attempts: MockAttempt[];
	enrollments: MockEnrollment[];
	streak: { current: number; longest: number; lastDate: string | null; totalDaysDone: number };
	leads: any[];
	school: any;
	codesIssued: number;
};

const STORAGE_KEY = "career-compass-mock";
const FIXTURES: Record<string, any> = { sample: sampleAttempt, full: fullAttempt };
const COURSE_DETAILS = courseDetails as Record<string, any>;
const PROGRAM_DETAILS = programDetails as Record<string, any>;
const PROGRAM_MATCHES = programMatches as Record<string, any>;
const DAY_TASKS = dayTasks as Record<string, any[]>;

const emptyState = (): MockState => ({
	student: null,
	consentStatus: "not_required",
	attempts: [],
	enrollments: [],
	streak: { current: 0, longest: 0, lastDate: null, totalDaysDone: 0 },
	leads: [
		{
			id: "lead_demo_1",
			status: "new",
			topic: "abroad",
			phone: "+91 98765 43210",
			note: "Wants to compare MBBS abroad with BDS in India.",
			student: { name: "Riya Sharma", stream: "MED", classLevel: 12 },
		},
		{
			id: "lead_demo_2",
			status: "contacted",
			topic: "program_choice",
			phone: "+91 91234 56789",
			note: null,
			student: { name: "Arjun Mehta", stream: "NONMED", classLevel: 11 },
		},
	],
	school: { id: "sch_demo", name: "Demo Public School, Gurugram", consentAttestation: null },
	codesIssued: 0,
});

const load = (): MockState => {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? { ...emptyState(), ...JSON.parse(raw) } : emptyState();
	} catch {
		return emptyState();
	}
};
const save = (state: MockState) => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

const id = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 12)}`;
const today = () => new Date().toISOString().slice(0, 10);
const nowIso = () => new Date().toISOString();

class MockHttpError {
	constructor(
		public status: number,
		public code: string,
		public message: string,
	) {}
}
const fail = (status: number, code: string, message: string): never => {
	throw new MockHttpError(status, code, message);
};

const requireStudent = (state: MockState) =>
	state.student ?? fail(404, "profile_required", "Set up your Career Compass profile first.");

// ─── Exam ─────────────────────────────────────────────────────────────────────

const attemptView = (a: MockAttempt) => {
	const fixture = FIXTURES[a.kind].attempt;
	return {
		id: a.id,
		kind: a.kind,
		stream: a.stream,
		status: a.status,
		createdAt: a.createdAt,
		completedAt: a.completedAt,
		sittings: fixture.sittings.map((s: any, i: number) => ({
			...s,
			status: a.sittings[i].status,
			deadline: a.sittings[i].deadline,
			answered: FIXTURES[a.kind].sittings[i].sections
				.flatMap((sec: any) => sec.items)
				.filter((it: any) => a.answers[it.id] != null).length,
		})),
	};
};

const findAttempt = (state: MockState, attemptId: string) =>
	state.attempts.find((a) => a.id === attemptId) ?? fail(404, "not_found", "Exam attempt not found.");

const reportFor = (a: MockAttempt, firstName = "Student") => {
	// Captured reports were made for "Demo Student"; use this student's name.
	const report = JSON.parse(JSON.stringify(FIXTURES[a.kind].report).replace(/Demo/g, firstName));
	report.attemptId = a.id;
	report.kind = a.kind;
	return report;
};

// ─── Plans and streak ─────────────────────────────────────────────────────────

const totalDays = (e: MockEnrollment) => (e.courseId === "starter" ? 7 : e.weeks * 7);
const courseTitle = (courseId: string) =>
	courseId === "starter" ? "7-Day Starter Streak" : (COURSE_DETAILS[courseId]?.course.title ?? "Course");
const currentDay = (e: MockEnrollment) => {
	const elapsed = Math.floor((Date.parse(today()) - Date.parse(e.startDate)) / 86400000) + 1;
	return Math.min(Math.max(elapsed, 1), totalDays(e));
};
const enrollmentView = (e: MockEnrollment) => {
	const done = Object.keys(e.done).length;
	const total = totalDays(e);
	return {
		id: e.id,
		courseId: e.courseId,
		title: courseTitle(e.courseId),
		weeks: e.courseId === "starter" ? 1 : e.weeks,
		status: done >= total ? "complete" : "active",
		startDate: e.startDate,
		totalDays: total,
		daysDone: done,
		currentDay: currentDay(e),
		progressPct: Math.round((100 * done) / total),
		todayDone: Object.values(e.done).includes(today()),
	};
};

// Day content: captured day 1 of the course (or the starter streak), with this day's number.
const dayTask = (e: MockEnrollment, day: number) => {
	const captured =
		DAY_TASKS[e.courseId]?.[0] ??
		DAY_TASKS.starter[Math.min(day, DAY_TASKS.starter.length) - 1] ??
		DAY_TASKS.starter[0];
	const task = structuredClone(captured);
	task.task = {
		...task.task,
		day,
		week: Math.ceil(day / 7),
		totalDays: totalDays(e),
		courseId: e.courseId,
		courseTitle: courseTitle(e.courseId),
	};
	task.completed = e.done[day] ? { date: e.done[day], result: null } : null;
	return task;
};

const BADGES = [
	{ days: 1, id: "first_day", label: "First step" },
	{ days: 3, id: "three_days", label: "3-day streak" },
	{ days: 7, id: "week", label: "One full week" },
];
const streakView = (state: MockState) => ({
	...state.streak,
	activeDays: state.streak.totalDaysDone,
	doneToday: state.streak.lastDate === today(),
	badges: BADGES.filter((b) => state.streak.longest >= b.days).map(({ id: badgeId, label }) => ({
		id: badgeId,
		label,
	})),
});

const todayView = (state: MockState) => {
	const active = state.enrollments
		.map((e) => ({ e, view: enrollmentView(e) }))
		.filter(({ view }) => view.status === "active");
	return {
		date: today(),
		cards: active.map(({ e, view }) => {
			const task = dayTask(e, view.currentDay).task;
			return {
				enrollmentId: e.id,
				courseTitle: view.title,
				day: view.currentDay,
				totalDays: view.totalDays,
				title: task.title,
				type: task.type,
				theme: task.theme ?? null,
				minutes: task.minutes,
				done: !!e.done[view.currentDay],
				missedDays: Array.from({ length: view.currentDay - 1 }, (_, i) => i + 1).filter((d) => !e.done[d]),
				lastResultScore: null,
			};
		}),
		streak: streakView(state),
		hasReport: state.attempts.some((a) => a.status === "complete"),
		suggestion: "Start the 7-day starter streak while you wait for your report, or pick a course to build a skill.",
	};
};

// ─── Routes ───────────────────────────────────────────────────────────────────

type Handler = (args: { state: MockState; params: string[]; body: any; query: Record<string, string> }) => any;
const routes: [string, RegExp, Handler][] = [
	["GET", /^\/exam\/overview$/, () => overview],
	["GET", /^\/consent\/text$/, () => consentText],

	// Profile
	["GET", /^\/me$/, ({ state }) => ({ student: { ...requireStudent(state), consentStatus: state.consentStatus } })],
	[
		"POST",
		/^\/me\/profile$/,
		({ state, body }) => {
			if (!body.acceptTerms) fail(400, "validation", "Please accept the terms and privacy policy.");
			const age = (Date.now() - Date.parse(body.dateOfBirth)) / (365.25 * 86400000);
			const isMinor = age < 18;
			state.student = {
				id: id("st"),
				name: body.name,
				email: "",
				phone: body.phone ?? null,
				classLevel: body.classLevel,
				stream: body.stream,
				schoolId: body.schoolToken ? "sch_demo" : null,
				isMinor,
				entitlement: { plan: body.schoolToken ? "school" : "self_free" },
				createdAt: nowIso(),
			};
			state.consentStatus = isMinor && !body.schoolToken ? "none" : "not_required";
			return { next: state.consentStatus === "none" ? "guardian_consent" : null };
		},
	],
	["GET", /^\/me\/today$/, ({ state }) => (requireStudent(state), todayView(state))],
	["GET", /^\/me\/export$/, ({ state }) => ({ exportedAt: nowIso(), ...state })],
	["DELETE", /^\/me$/, ({ state }) => (Object.assign(state, emptyState()), { deleted: true })],
	[
		"POST",
		/^\/tokens\/redeem$/,
		({ state, body }) => {
			if (!/^EDV-/i.test(body.code ?? ""))
				fail(400, "invalid_code", "That code is not valid. Demo codes start with EDV-.");
			requireStudent(state).entitlement = { plan: "school" };
			if (state.consentStatus !== "granted") state.consentStatus = "not_required";
			return { ok: true };
		},
	],
	[
		"POST",
		/^\/handoff$/,
		({ state, body }) => {
			const student = requireStudent(state);
			state.leads.unshift({
				id: id("lead"),
				status: "new",
				topic: body.topic,
				phone: body.phone ?? null,
				note: null,
				student: { name: student.name, stream: student.stream, classLevel: student.classLevel },
			});
			return { message: "Thanks! An Edvia counsellor will call you within one working day." };
		},
	],

	// Consent
	["GET", /^\/consent\/status$/, ({ state }) => ({ status: state.consentStatus })],
	[
		"POST",
		/^\/consent\/guardian-request$/,
		({ state }) => {
			state.consentStatus = "pending";
			return {
				message: "We will send your parent or guardian a secure link.",
				devLink: `${window.location.origin}/#/consent/demo-guardian-token`,
			};
		},
	],
	[
		"GET",
		/^\/consent\/guardian\/([^/]+)$/,
		({ state }) => ({
			status:
				state.consentStatus === "granted" || state.consentStatus === "denied" || state.consentStatus === "revoked"
					? state.consentStatus
					: "pending",
			studentFirstName: state.student?.name?.split(" ")[0] ?? "your child",
			guardianName: "",
			text: (consentText as any).guardian,
		}),
	],
	[
		"POST",
		/^\/consent\/guardian\/([^/]+)$/,
		({ state, body }) => {
			if (body.accept && !body.confirmAdult)
				fail(400, "validation", "Please confirm you are the parent or legal guardian.");
			state.consentStatus = body.accept ? "granted" : "denied";
			return {
				message: body.accept
					? "Thank you. Your child can now take the exam."
					: "Thank you. We have recorded that you do not agree.",
			};
		},
	],
	["POST", /^\/consent\/guardian\/([^/]+)\/revoke$/, ({ state }) => ((state.consentStatus = "revoked"), { ok: true })],

	// Exam
	["GET", /^\/exam\/attempts$/, ({ state }) => ({ attempts: state.attempts.map(attemptView) })],
	[
		"POST",
		/^\/exam\/attempts$/,
		({ state, body }) => {
			const kind = body.kind === "full" ? "full" : "sample";
			const student = kind === "full" ? requireStudent(state) : state.student;
			if (kind === "full" && !["granted", "not_required"].includes(state.consentStatus))
				fail(403, "consent_required", "Your parent or guardian needs to approve first.");
			const open = state.attempts.find((a) => a.status === "in_progress" && a.kind === kind);
			if (open) return attemptView(open);
			const attempt: MockAttempt = {
				id: id("at"),
				kind,
				stream: student?.stream ?? "NONMED",
				status: "in_progress",
				createdAt: nowIso(),
				completedAt: null,
				sittings: FIXTURES[kind].attempt.sittings.map((s: any) => ({
					id: s.id,
					status: "ready",
					startedAt: null,
					deadline: null,
				})),
				answers: {},
			};
			state.attempts.unshift(attempt);
			return attemptView(attempt);
		},
	],
	["GET", /^\/exam\/attempts\/([^/]+)$/, ({ state, params }) => attemptView(findAttempt(state, params[0]))],
	[
		"POST",
		/^\/exam\/attempts\/([^/]+)\/sittings\/(\d+)\/start$/,
		({ state, params }) => {
			const attempt = findAttempt(state, params[0]);
			const index = Number(params[1]) - 1;
			const sitting = attempt.sittings[index] ?? fail(404, "not_found", "Sitting not found.");
			if (sitting.status === "done") fail(409, "already_submitted", "This sitting is already submitted.");
			const captured = FIXTURES[attempt.kind].sittings[index];
			if (sitting.status === "ready") {
				sitting.status = "active";
				sitting.startedAt = nowIso();
				sitting.deadline = captured.sitting.timed
					? new Date(Date.now() + captured.sitting.minutes * 60000).toISOString()
					: null;
			}
			return {
				sitting: {
					...captured.sitting,
					startedAt: sitting.startedAt,
					deadline: sitting.deadline,
					serverTime: nowIso(),
				},
				sections: captured.sections.map((sec: any) => ({
					...sec,
					items: sec.items.map((it: any) => ({ ...it, answer: attempt.answers[it.id]?.a ?? null })),
				})),
			};
		},
	],
	[
		"PUT",
		/^\/exam\/attempts\/([^/]+)\/responses$/,
		({ state, params, body }) => {
			const attempt = findAttempt(state, params[0]);
			Object.assign(attempt.answers, body.answers ?? {});
			return { saved: Object.keys(body.answers ?? {}).length };
		},
	],
	[
		"POST",
		/^\/exam\/attempts\/([^/]+)\/sittings\/(\d+)\/submit$/,
		({ state, params }) => {
			const sitting =
				findAttempt(state, params[0]).sittings[Number(params[1]) - 1] ?? fail(404, "not_found", "Sitting not found.");
			sitting.status = "done";
			return { ok: true };
		},
	],
	["PUT", /^\/exam\/attempts\/([^/]+)\/academic$/, () => ({ ok: true })],
	[
		"POST",
		/^\/exam\/attempts\/([^/]+)\/finish$/,
		({ state, params }) => {
			const attempt = findAttempt(state, params[0]);
			if (attempt.sittings.some((s) => s.status !== "done")) fail(409, "not_finished", "Finish all sittings first.");
			attempt.status = "complete";
			attempt.completedAt = nowIso();
			const d = today();
			if (state.streak.lastDate !== d) {
				const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
				state.streak.current = state.streak.lastDate === yesterday ? state.streak.current + 1 : 1;
				state.streak.longest = Math.max(state.streak.longest, state.streak.current);
				state.streak.totalDaysDone += 1;
				state.streak.lastDate = d;
			}
			return { ok: true };
		},
	],
	[
		"GET",
		/^\/exam\/attempts\/([^/]+)\/report$/,
		({ state, params }) => {
			const attempt = findAttempt(state, params[0]);
			if (attempt.status !== "complete") fail(409, "not_finished", "Finish the exam to see your report.");
			return reportFor(attempt, state.student?.name?.split(" ")[0]);
		},
	],
	["POST", /^\/exam\/attempts\/([^/]+)\/report-link$/, ({ params }) => ({ url: `/report/${params[0]}` })],
	[
		"GET",
		/^\/me\/report$/,
		({ state }) => {
			requireStudent(state);
			const done = state.attempts.filter((a) => a.status === "complete");
			const latest = done.find((a) => a.kind === "full") ?? done[0] ?? fail(404, "no_report", "No report yet.");
			return reportFor(latest, state.student?.name?.split(" ")[0]);
		},
	],

	// Programs
	[
		"GET",
		/^\/programs$/,
		({ query }) => {
			if (!query.stream) return programs;
			const list = (programs as any).programs.filter((p: any) => !p.streams || p.streams.includes(query.stream));
			return { ...programs, programs: list.length ? list : (programs as any).programs };
		},
	],
	[
		"GET",
		/^\/programs\/([^/]+)$/,
		({ params }) => ({ program: PROGRAM_DETAILS[params[0]] ?? fail(404, "not_found", "Program not found.") }),
	],
	[
		"GET",
		/^\/me\/programs\/([^/]+)$/,
		({ state, params }) =>
			state.attempts.some((a) => a.status === "complete") ? (PROGRAM_MATCHES[params[0]] ?? {}) : {},
	],

	// Courses and plans
	["GET", /^\/courses$/, () => courses],
	[
		"GET",
		/^\/courses\/([^/]+)$/,
		({ params }) => COURSE_DETAILS[params[0]] ?? fail(404, "not_found", "Course not found."),
	],
	[
		"GET",
		/^\/me\/recommendations$/,
		({ state }) => {
			const done = state.attempts.find((a) => a.status === "complete");
			if (!done)
				return {
					gaps: [],
					message: "Finish the exam to get a personal plan. You can start the 7-day starter streak now.",
				};
			const plan = FIXTURES[done.kind].report.report.plan;
			return { gaps: plan.gaps, starter: plan.starter, why: plan.why };
		},
	],
	["GET", /^\/enrollments$/, ({ state }) => ({ enrollments: state.enrollments.map(enrollmentView) })],
	[
		"POST",
		/^\/enrollments$/,
		({ state, body }) => {
			requireStudent(state);
			const existing = state.enrollments.find(
				(e) => e.courseId === body.courseId && enrollmentView(e).status === "active",
			);
			if (existing) return { enrollment: enrollmentView(existing) };
			const enrollment: MockEnrollment = {
				id: id("en"),
				courseId: body.courseId,
				weeks: body.courseId === "starter" ? 1 : Number(body.weeks) || 2,
				startDate: today(),
				done: {},
			};
			state.enrollments.push(enrollment);
			return { enrollment: enrollmentView(enrollment) };
		},
	],
	[
		"GET",
		/^\/enrollments\/([^/]+)\/days\/(\d+)$/,
		({ state, params }) => {
			const enrollment = state.enrollments.find((e) => e.id === params[0]) ?? fail(404, "not_found", "Plan not found.");
			const day = Number(params[1]);
			if (day > currentDay(enrollment))
				fail(403, "forbidden", "This day is not open yet. Come back on the day: daily steps are what build the habit.");
			return dayTask(enrollment, day);
		},
	],
	[
		"POST",
		/^\/enrollments\/([^/]+)\/days\/(\d+)\/complete$/,
		({ state, params, body }) => {
			const enrollment = state.enrollments.find((e) => e.id === params[0]) ?? fail(404, "not_found", "Plan not found.");
			const day = Number(params[1]);
			if (!enrollment.done[day]) {
				enrollment.done[day] = today();
				const s = state.streak;
				if (s.lastDate !== today()) {
					const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
					s.current = s.lastDate === yesterday ? s.current + 1 : 1;
					s.longest = Math.max(s.longest, s.current);
					s.lastDate = today();
				}
				s.totalDaysDone += 1;
			}
			const answered = Object.keys(body.answers ?? {}).length;
			const finished = Object.keys(enrollment.done).length >= totalDays(enrollment);
			return {
				result: {
					details: [],
					missedIds: [],
					reflection: body.reflection ?? null,
					habitRating: body.habitRating ?? null,
					...(answered ? { correct: answered, total: answered, score: 100 } : {}),
				},
				courseFinished: finished,
				streak: streakView(state),
				nextDay: finished ? null : Math.min(day + 1, totalDays(enrollment)),
			};
		},
	],

	// School
	["GET", /^\/schools\/me$/, ({ state }) => ({ school: state.school })],
	[
		"GET",
		/^\/schools\/me\/dashboard$/,
		({ state }) => ({
			codes: { issued: state.codesIssued, redeemed: Math.min(state.codesIssued, 42) },
			students: { registered: 64, completed: 41, completionRate: 64 },
			byStream: { MED: 18, SUPERMED: 6, NONMED: 21, COM: 12, ARTS: 7 },
			topPrograms: { "MBBS (Doctor)": 9, "B.Tech Computer Science": 8, "B.Com (Hons)": 6, "B.Des (Design)": 5 },
			commonGaps: { "Number skills": 14, "Logical reasoning": 11, "Reading and comprehension": 7 },
			privacyNote:
				"You see group totals only. Individual reports stay private unless a student and their parent choose to share.",
		}),
	],
	[
		"POST",
		/^\/schools\/me\/consent-attestation$/,
		({ state, body }) => {
			if (!body.acknowledge) fail(400, "validation", "Please confirm the statements on behalf of the school.");
			state.school.consentAttestation = { signedBy: body.signedBy, designation: body.designation, date: body.date };
			return { ok: true };
		},
	],
	[
		"POST",
		/^\/schools\/me\/tokens$/,
		({ state, body }) => {
			const count = Math.min(Math.max(Number(body.count) || 1, 1), 2000);
			state.codesIssued += count;
			const codes = Array.from({ length: count }, () => "EDV-" + Math.random().toString(36).slice(2, 10).toUpperCase());
			return { count, codes };
		},
	],
	[
		"GET",
		/^\/schools\/me\/students$/,
		() =>
			"name,class,stream,status\nRiya Sharma,12,MED,completed\nArjun Mehta,11,NONMED,in_progress\nSara Khan,12,COM,completed\n",
	],

	// Counsellor
	["GET", /^\/counsellor\/leads$/, ({ state }) => ({ leads: state.leads })],
	[
		"GET",
		/^\/counsellor\/leads\/([^/]+)$/,
		({ state, params }) => {
			const lead = state.leads.find((l) => l.id === params[0]) ?? fail(404, "not_found", "Request not found.");
			return { ...lead, report: (fullAttempt as any).report.report };
		},
	],
	[
		"POST",
		/^\/counsellor\/leads\/([^/]+)$/,
		({ state, params, body }) => {
			const lead = state.leads.find((l) => l.id === params[0]) ?? fail(404, "not_found", "Request not found.");
			lead.status = body.status;
			return lead;
		},
	],
];

// ─── Adapter ──────────────────────────────────────────────────────────────────

const respond = (config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse => ({
	data,
	status,
	statusText: String(status),
	headers: {},
	config,
});

export const careerCompassMockAdapter: AxiosAdapter = async (config) => {
	// Small delay so loading states are visible, like a real network call.
	await new Promise((resolve) => setTimeout(resolve, 250));

	const method = (config.method ?? "get").toUpperCase();
	const path = (config.url ?? "").split("?")[0];
	const query = Object.fromEntries(
		Object.entries((config.params ?? {}) as Record<string, unknown>).map(([k, v]) => [k, String(v)]),
	);
	const body = typeof config.data === "string" && config.data ? JSON.parse(config.data) : (config.data ?? {});

	const state = load();
	for (const [routeMethod, pattern, handler] of routes) {
		const match = routeMethod === method ? pattern.exec(path) : null;
		if (!match) continue;
		try {
			const data = handler({ state, params: match.slice(1), body, query });
			save(state);
			return respond(config, 200, structuredClone(data));
		} catch (error) {
			if (!(error instanceof MockHttpError)) throw error;
			const response = respond(config, error.status, { error: { code: error.code, message: error.message } });
			throw new AxiosError(error.message, String(error.status), config, null, response);
		}
	}
	const response = respond(config, 404, {
		error: { code: "not_found", message: `Mock API has no route for ${method} ${path}` },
	});
	throw new AxiosError("Not found", "404", config, null, response);
};
