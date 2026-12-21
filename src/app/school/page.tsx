"use client";
import { useCallback, useEffect, useState } from "react";
import { Building2, CheckCircle2, Clock, FileSignature, LineChart, Send, Ticket } from "lucide-react";
import CommonAuth from "@/components/auth/CommonAuth";
import Loading from "@/components/common/Loading";
import SlideUpModal from "@/components/common/SlideUpModal";
import { useAuth } from "@/hook/useAuth";
import { useQuery } from "@/hook/useQuery";
import useToastNotification from "@/hook/useToastNotification";
import { getConsentText } from "@/store/feature/career-compass/consent/consentApi";
import {
	createStudentCodes,
	getMySchoolRequest,
	getSchool,
	getSchoolDashboard,
	getStudentListCsv,
	signConsentAttestation,
	submitSchoolRequest,
	type SchoolRequestStatus,
} from "@/store/feature/career-compass/school/schoolApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { download } from "@/utils/download";

const STREAMS = ["MED", "SUPERMED", "NONMED", "COM", "ARTS"];
const card = "rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5";
const inputClass =
	"w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]";
const labelClass = "mb-1.5 mt-4 block text-[14px] font-semibold text-[#0B1020]";
const primaryButton =
	"inline-flex items-center justify-center gap-2 rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50";
const outlineButton =
	"inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#868FA2] bg-white px-5 py-[10px] text-[14px] font-medium text-[#0B1020] transition hover:bg-[#F7F9FD]";

const CountTable = ({ counts }: { counts: Record<string, number> }) =>
	Object.keys(counts).length ? (
		<div>
			{Object.entries(counts)
				.sort((a, b) => b[1] - a[1])
				.map(([label, count]) => (
					<div key={label} className="flex justify-between border-b border-[#0B1020]/[0.08] py-1.5 last:border-0">
						<span className="text-[#0B1020]">{label}</span>
						<b className="text-[#0B1020]">{count}</b>
					</div>
				))}
		</div>
	) : (
		<p className="text-[13px] text-[#5B6275]">
			Not enough students yet (groups under 5 are hidden to protect privacy).
		</p>
	);

const ONBOARDING_STEPS = [
	{
		icon: Send,
		title: "Register your school",
		desc: "Tell us about your school. Our team verifies and approves it, usually within 1–2 working days.",
	},
	{
		icon: FileSignature,
		title: "Sign the consent attestation",
		desc: "Confirm parents have consented, so students under 18 can start right away.",
	},
	{
		icon: Ticket,
		title: "Issue student codes",
		desc: "Create one free access code per student and share the list with class teachers.",
	},
	{
		icon: LineChart,
		title: "Track your batch",
		desc: "See completion, stream-wise trends and common skill gaps—privacy-safe, in one dashboard.",
	},
] as const;

const HowItWorks = () => (
	<ol className="grid gap-3 sm:grid-cols-2">
		{ONBOARDING_STEPS.map((step, idx) => {
			const Icon = step.icon;
			return (
				<li key={step.title} className="flex gap-3 rounded-xl border border-[#0B1020]/[0.08] bg-white p-4">
					<span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
						<Icon className="h-4 w-4" />
					</span>
					<div>
						<p className="text-[14px] font-semibold text-[#0B1020]">
							{idx + 1}. {step.title}
						</p>
						<p className="mt-0.5 text-[13px] leading-[20px] text-[#5B6275]">{step.desc}</p>
					</div>
				</li>
			);
		})}
	</ol>
);

const tabButton = (active: boolean) =>
	`flex-1 rounded-md px-3 py-2 text-[14px] font-semibold transition ${
		active ? "bg-white text-[#0B1020] shadow-sm" : "text-[#5B6275] hover:text-[#0B1020]"
	}`;

export default function CareerCompassSchool() {
	const dispatch = useAppDispatch();
	const query = useQuery();
	const { showToast } = useToastNotification();
	const { isAnonymous, userDetails, loading: authLoading } = useAuth();
	const { school, dashboard, error, noSchool } = useAppSelector((state) => state.careerCompassSchool);
	useErrorToast(error);
	const [tab, setTab] = useState<"register" | "login">("register");
	const [request, setRequest] = useState<SchoolRequestStatus | null | undefined>(undefined);
	const [showAttestation, setShowAttestation] = useState(false);
	const [showCodes, setShowCodes] = useState(false);

	useEffect(() => {
		if (query?.tab === "login" || query?.tab === "register") setTab(query.tab);
	}, [query]);

	const load = useCallback(() => {
		dispatch(getSchool());
		dispatch(getSchoolDashboard());
	}, [dispatch]);

	useEffect(() => {
		if (!authLoading && !isAnonymous) {
			load();
		}
	}, [authLoading, isAnonymous, load]);

	// Signed in but no approved school: look up the user's registration request.
	useEffect(() => {
		if (!noSchool) return;
		dispatch(getMySchoolRequest())
			.unwrap()
			.then((res) => setRequest(res.request))
			.catch(() => setRequest(null));
	}, [noSchool, dispatch]);

	if (authLoading) return <Loading />;

	if (isAnonymous) {
		return (
			<div className="bg-gradient-to-b from-[#EFF5FF] via-white to-white">
				<div className="mx-auto grid w-full max-w-[1100px] gap-10 px-5 py-12 md:grid-cols-[1.1fr_1fr] md:py-16">
					<div>
						<span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700">
							<Building2 className="h-3.5 w-3.5" />
							For Schools
						</span>
						<h1 className="mt-3 text-[30px] font-extrabold leading-tight tracking-tight text-blue-950 sm:text-[38px]">
							Career guidance for your whole Class 11–12 batch
						</h1>
						<p className="mt-3 max-w-[480px] text-[15px] leading-[24px] text-[#5B6275]">
							Give every student the full Career Compass assessment and a personal degree-match report, and get a
							privacy-safe dashboard of your batch.
						</p>
						<p className="mb-3 mt-8 text-[13px] font-semibold uppercase tracking-wider text-blue-700">
							How it works
						</p>
						<HowItWorks />
					</div>

					<div className="w-full self-start rounded-2xl border border-[#0B1020]/[0.08] bg-white p-5 shadow-[0_20px_50px_-15px_rgba(23,118,240,0.16)] sm:p-6">
						<div className="mb-5 flex gap-1 rounded-lg bg-slate-100 p-1">
							<button type="button" className={tabButton(tab === "register")} onClick={() => setTab("register")}>
								Register school
							</button>
							<button type="button" className={tabButton(tab === "login")} onClick={() => setTab("login")}>
								School sign in
							</button>
						</div>
						{tab === "register" ? (
							<RegisterSchoolForm onSignIn={() => setTab("login")} />
						) : (
							<>
								<p className="mb-3 text-[13px] leading-[20px] text-[#5B6275]">
									Already approved? Sign in (or create your login) with the <b>same email</b> you used to register
									your school.
								</p>
								<CommonAuth mode="inline" initialTab="login" />
							</>
						)}
					</div>
				</div>
			</div>
		);
	}

	if (noSchool) {
		if (request === undefined) return <Loading />;
		return (
			<div className="mx-auto w-full max-w-[640px] px-5 py-12">
				{request?.status === "pending" ? (
					<div className={`${card} text-center`}>
						<span className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
							<Clock className="h-6 w-6" />
						</span>
						<h1 className="mt-3 text-[22px] font-bold text-[#0B1020]">Your request is under review</h1>
						<p className="mt-2 text-[15px] leading-[24px] text-[#5B6275]">
							We received the registration for <b>{request.schoolName}</b>, {request.city}. Our team will verify it
							and email <b>{request.contactEmail}</b>, usually within 1–2 working days. Once approved, this page
							becomes your school dashboard.
						</p>
					</div>
				) : (
					<>
						{request?.status === "rejected" && (
							<div className="mb-4 rounded-[8px] bg-[#FDECEC] px-4 py-3 text-[14px] text-[#8A1C1C]">
								Your earlier request for <b>{request.schoolName}</b> was not approved
								{request.reviewNote ? `: ${request.reviewNote}` : "."} You can submit a new one below.
							</div>
						)}
						<div className={card}>
							<h1 className="text-[22px] font-bold text-[#0B1020]">Register your school</h1>
							<p className="mb-2 mt-1 text-[14px] text-[#5B6275]">
								No school is linked to <b>{userDetails?.email || "this account"}</b> yet. Submit your school
								details and we&apos;ll link it to this email once approved.
							</p>
							<RegisterSchoolForm
								defaultEmail={userDetails?.email}
								defaultName={[userDetails?.firstName, userDetails?.lastName].filter(Boolean).join(" ")}
								onSubmitted={setRequest}
							/>
						</div>
					</>
				)}
			</div>
		);
	}

	// Errors are shown as a toast (useErrorToast).
	if (error) return null;
	if (!school || !dashboard) return <Loading />;

	const stats = [
		[dashboard.codes.issued, "codes issued"],
		[dashboard.students.registered, "registered"],
		[dashboard.students.completed, "completed"],
		[dashboard.students.completionRate + "%", "completion"],
	];
	const checklist = [
		{
			done: !!school.consentAttestation,
			title: "Sign the consent attestation",
			desc: "Required before codes can be issued, so students under 18 can start without separate parent sign-off.",
			action: !school.consentAttestation ? { label: "Sign now", onClick: () => setShowAttestation(true) } : null,
		},
		{
			done: (dashboard.codes.issued ?? 0) > 0,
			title: "Create student codes",
			desc: "One code per student. Download the CSV and hand codes out class-wise.",
			action: school.consentAttestation ? { label: "Create codes", onClick: () => setShowCodes(true) } : null,
		},
		{
			done: (dashboard.students.registered ?? 0) > 0,
			title: "Students redeem their code",
			desc: "Students sign up on this site and enter the code during registration (or via “I have a school code” on their dashboard).",
			action: null,
		},
		{
			done: (dashboard.students.completed ?? 0) > 0,
			title: "Review your batch insights",
			desc: "Stream-wise trends and common skill gaps appear below once enough students finish.",
			action: null,
		},
	];
	const allDone = checklist.every((step) => step.done);

	return (
		<div className="mx-auto w-full max-w-[1100px] px-5 pt-8 pb-16">
			<p className="text-[13px] font-semibold uppercase tracking-wider text-blue-700">School dashboard</p>
			<h1 className="mt-1 text-[28px] font-bold text-[#0B1020] md:text-[34px]">{school.name}</h1>

			{!allDone && (
				<div className={`${card} mt-5`}>
					<p className="text-[16px] font-semibold text-[#0B1020]">Getting started</p>
					<ol className="mt-3 space-y-3">
						{checklist.map((step, idx) => (
							<li key={step.title} className="flex flex-wrap items-start gap-3">
								<span
									className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
										step.done ? "bg-[#E6F6ED] text-[#145C35]" : "bg-slate-100 text-[#5B6275]"
									}`}>
									{step.done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
								</span>
								<div className="min-w-0 flex-1">
									<p className={`text-[15px] font-semibold ${step.done ? "text-[#5B6275] line-through" : "text-[#0B1020]"}`}>
										{step.title}
									</p>
									<p className="text-[13px] leading-[20px] text-[#5B6275]">{step.desc}</p>
								</div>
								{!step.done && step.action && (
									<button type="button" onClick={step.action.onClick} className={primaryButton}>
										{step.action.label}
									</button>
								)}
							</li>
						))}
					</ol>
				</div>
			)}

			{school.consentAttestation && (
				<p className="my-4 rounded-[8px] bg-[#E6F6ED] px-4 py-3 text-[14px] text-[#145C35]">
					Consent attestation signed by {school.consentAttestation.signedBy}.
				</p>
			)}

			<div className="my-4 grid grid-cols-2 gap-3 md:grid-cols-4">
				{stats.map(([value, label]) => (
					<div key={label} className={`${card} text-center`}>
						<p className="text-[30px] font-bold text-[#1776F0]">{value ?? "–"}</p>
						<p className="text-[13px] text-[#5B6275]">{label}</p>
					</div>
				))}
			</div>

			<div className="flex flex-wrap gap-3">
				<button
					type="button"
					disabled={!school.consentAttestation}
					title={!school.consentAttestation ? "Sign the consent attestation first" : undefined}
					onClick={() => setShowCodes(true)}
					className={primaryButton}>
					Create codes
				</button>
				<button
					type="button"
					className={outlineButton}
					onClick={async () => {
						try {
							const csv = await dispatch(getStudentListCsv()).unwrap();
							download(typeof csv === "string" ? csv : JSON.stringify(csv), "text/csv", "students.csv");
						} catch (err) {
							showToast((err as { message?: string }).message ?? "Could not download the list.", "error");
						}
					}}>
					Student list
				</button>
			</div>

			<div className="mt-4 grid gap-4 md:grid-cols-3">
				<div className={card}>
					<p className="mb-2 text-[16px] font-semibold text-[#0B1020]">Students by stream</p>
					<CountTable counts={dashboard.byStream} />
				</div>
				<div className={card}>
					<p className="mb-2 text-[16px] font-semibold text-[#0B1020]">Most common top programs</p>
					<CountTable counts={dashboard.topPrograms} />
				</div>
				<div className={card}>
					<p className="mb-2 text-[16px] font-semibold text-[#0B1020]">Skills most students need to improve</p>
					<CountTable counts={dashboard.commonGaps} />
				</div>
			</div>
			<p className="mt-4 text-[15px] text-[#5B6275]">{dashboard.privacyNote}</p>

			{showAttestation && (
				<AttestationModal
					onClose={() => setShowAttestation(false)}
					onDone={() => {
						setShowAttestation(false);
						load();
					}}
				/>
			)}
			{showCodes && (
				<CreateCodesModal
					onClose={() => {
						setShowCodes(false);
						load();
					}}
				/>
			)}
		</div>
	);
}

const BOARDS = ["CBSE", "ICSE / ISC", "State Board", "IB", "Cambridge (IGCSE)", "Other"];

const RegisterSchoolForm = ({
	defaultEmail,
	defaultName,
	onSubmitted,
	onSignIn,
}: {
	defaultEmail?: string;
	defaultName?: string;
	onSubmitted?: (request: SchoolRequestStatus) => void;
	onSignIn?: () => void;
}) => {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const [form, setForm] = useState({
		schoolName: "",
		city: "",
		board: "",
		contactName: defaultName || "",
		designation: "",
		contactEmail: defaultEmail || "",
		contactPhone: "",
		studentCount: "",
		message: "",
	});
	const [loading, setLoading] = useState(false);
	const [submitted, setSubmitted] = useState<SchoolRequestStatus | null>(null);
	const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
		setForm((prev) => ({ ...prev, [key]: e.target.value }));

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		try {
			const res = await dispatch(
				submitSchoolRequest({
					...form,
					board: form.board || undefined,
					designation: form.designation || undefined,
					message: form.message || undefined,
					studentCount: form.studentCount ? Number(form.studentCount) : undefined,
				}),
			).unwrap();
			setSubmitted(res.request);
			onSubmitted?.(res.request);
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not submit your request.", "error");
		} finally {
			setLoading(false);
		}
	};

	if (submitted && !onSubmitted) {
		return (
			<div className="py-4 text-center">
				<span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#E6F6ED] text-[#145C35]">
					<CheckCircle2 className="h-6 w-6" />
				</span>
				<p className="mt-3 text-[18px] font-semibold text-[#0B1020]">Request received</p>
				<p className="mt-2 text-[14px] leading-[22px] text-[#5B6275]">
					We&apos;ll verify <b>{submitted.schoolName}</b> and email <b>{submitted.contactEmail}</b>, usually within
					1–2 working days. After approval, sign in with this same email to open your dashboard.
				</p>
				{onSignIn && (
					<button type="button" onClick={onSignIn} className={`${outlineButton} mt-4`}>
						Go to school sign in
					</button>
				)}
			</div>
		);
	}

	return (
		<form onSubmit={handleSubmit}>
			<label className="mb-1.5 block text-[14px] font-semibold text-[#0B1020]">School name</label>
			<input className={inputClass} value={form.schoolName} onChange={set("schoolName")} required minLength={2} />
			<div className="grid gap-x-3 sm:grid-cols-2">
				<div>
					<label className={labelClass}>City</label>
					<input className={inputClass} value={form.city} onChange={set("city")} required />
				</div>
				<div>
					<label className={labelClass}>Board</label>
					<select className={inputClass} value={form.board} onChange={set("board")}>
						<option value="">Select</option>
						{BOARDS.map((b) => (
							<option key={b} value={b}>
								{b}
							</option>
						))}
					</select>
				</div>
				<div>
					<label className={labelClass}>Your name</label>
					<input className={inputClass} value={form.contactName} onChange={set("contactName")} required />
				</div>
				<div>
					<label className={labelClass}>Designation</label>
					<input
						className={inputClass}
						value={form.designation}
						onChange={set("designation")}
						placeholder="e.g. Principal, Counsellor"
					/>
				</div>
				<div>
					<label className={labelClass}>Official email</label>
					<input
						className={inputClass}
						type="email"
						value={form.contactEmail}
						onChange={set("contactEmail")}
						readOnly={!!defaultEmail}
						required
					/>
				</div>
				<div>
					<label className={labelClass}>Phone</label>
					<input
						className={inputClass}
						type="tel"
						value={form.contactPhone}
						onChange={set("contactPhone")}
						required
						minLength={7}
						maxLength={20}
					/>
				</div>
			</div>
			<label className={labelClass}>Students in Class 11–12 (approx.)</label>
			<input
				className={inputClass}
				type="number"
				min={0}
				max={100000}
				value={form.studentCount}
				onChange={set("studentCount")}
			/>
			<p className="mt-3 text-[12px] leading-[18px] text-[#5B6275]">
				This email becomes your school admin login after approval.
			</p>
			<button type="submit" disabled={loading} className={`${primaryButton} mt-4 w-full`}>
				{loading ? "Submitting..." : "Submit for approval"}
			</button>
		</form>
	);
};

const AttestationModal = ({ onClose, onDone }: { onClose: () => void; onDone: () => void }) => {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const consentText = useAppSelector((state) => state.careerCompassConsent.text);
	const [signedBy, setSignedBy] = useState("");
	const [designation, setDesignation] = useState("");
	const [documentRef, setDocumentRef] = useState("");
	const [date, setDate] = useState("");
	const [acknowledge, setAcknowledge] = useState(false);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (!consentText) dispatch(getConsentText());
	}, [consentText, dispatch]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		try {
			await dispatch(signConsentAttestation({ signedBy, designation, documentRef, date, acknowledge })).unwrap();
			onDone();
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not sign the attestation.", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<SlideUpModal onClose={onClose} maxWidthClass="max-w-[560px]">
			<form onSubmit={handleSubmit}>
				{!consentText ? (
					<p className="text-[15px] text-[#5B6275]">Loading...</p>
				) : (
					<>
						<p className="text-[20px] font-semibold text-[#0B1020]">{consentText.school.title}</p>
						<p className="mt-2 text-[15px] text-[#5B6275]">{consentText.school.body}</p>
						<label className={labelClass}>Signed by</label>
						<input className={inputClass} value={signedBy} onChange={(e) => setSignedBy(e.target.value)} required />
						<label className={labelClass}>Designation</label>
						<input
							className={inputClass}
							value={designation}
							onChange={(e) => setDesignation(e.target.value)}
							required
						/>
						<label className={labelClass}>Consent document reference</label>
						<input
							className={inputClass}
							value={documentRef}
							onChange={(e) => setDocumentRef(e.target.value)}
							placeholder="e.g. Parent consent circular 12/2026"
							required
						/>
						<label className={labelClass}>Date</label>
						<input className={inputClass} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
						<label className="my-4 flex items-start gap-3 text-[15px] text-[#0B1020]">
							<input
								type="checkbox"
								checked={acknowledge}
								onChange={(e) => setAcknowledge(e.target.checked)}
								className="mt-1 size-5 accent-[#1776F0]"
							/>
							<span>I confirm the statements above on behalf of the school.</span>
						</label>
						<button type="submit" disabled={loading} className={`${primaryButton} w-full`}>
							{loading ? "Signing..." : "Sign attestation"}
						</button>
					</>
				)}
				<button type="button" onClick={onClose} className="mt-3 w-full py-2 text-[15px] font-medium text-[#0B1020]">
					Cancel
				</button>
			</form>
		</SlideUpModal>
	);
};

const CreateCodesModal = ({ onClose }: { onClose: () => void }) => {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const [count, setCount] = useState("50");
	const [stream, setStream] = useState("");
	const [created, setCreated] = useState<{ count: number; csv: string } | null>(null);
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		try {
			const result = await dispatch(createStudentCodes({ count: Number(count), stream: stream || undefined })).unwrap();
			setCreated({ count: result.count, csv: "code\n" + result.codes.join("\n") });
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not create codes.", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<SlideUpModal onClose={onClose}>
			<form onSubmit={handleSubmit}>
				<p className="text-[20px] font-semibold text-[#0B1020]">Create student codes</p>
				<p className="mt-1 text-[15px] text-[#5B6275]">Each code gives one student the full exam for free.</p>
				{created && (
					<div className="mt-3 rounded-[8px] bg-[#E6F6ED] px-4 py-3 text-[14px] text-[#145C35]">
						{created.count} codes created.{" "}
						<button
							type="button"
							onClick={() => download(created.csv, "text/csv", "career-compass-codes.csv")}
							className="font-semibold text-[#1776F0] underline">
							Download CSV
						</button>
					</div>
				)}
				<label className={labelClass}>How many</label>
				<input
					className={inputClass}
					type="number"
					min={1}
					max={2000}
					value={count}
					onChange={(e) => setCount(e.target.value)}
				/>
				<label className={labelClass}>Stream</label>
				<select className={inputClass} value={stream} onChange={(e) => setStream(e.target.value)}>
					<option value="">Any stream</option>
					{STREAMS.map((s) => (
						<option key={s} value={s}>
							{s}
						</option>
					))}
				</select>
				<button type="submit" disabled={loading} className={`${primaryButton} mt-5 w-full`}>
					{loading ? "Creating..." : "Create codes"}
				</button>
				<button type="button" onClick={onClose} className="mt-3 w-full py-2 text-[15px] font-medium text-[#0B1020]">
					Close
				</button>
			</form>
		</SlideUpModal>
	);
};
