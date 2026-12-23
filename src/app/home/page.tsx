"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
	ArrowRight,
	CheckCircle2,
	Clock,
	Compass,
	Download,
	Flame,
	GraduationCap,
	KeyRound,
	Play,
	Sparkles,
	Trash2,
	Trophy,
} from "lucide-react";
import Loading from "@/components/common/Loading";
import SlideUpModal from "@/components/common/SlideUpModal";
import CareerCompassTabs from "@/components/career-compass/CareerCompassTabs";
import ProfileSetupModal from "@/components/career-compass/ProfileSetupModal";
import RedeemModal from "@/components/career-compass/RedeemModal";
import useErrorToast from "@/hook/useErrorToast";
import { useQuery } from "@/hook/useQuery";
import useToastNotification from "@/hook/useToastNotification";
import { createAttempt, getAttempts, getExamOverview } from "@/store/feature/career-compass/exam/examApi";
import { deleteAccount, exportMyData, getMe, getToday } from "@/store/feature/career-compass/profile/profileApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Loose } from "@/store/types/careerCompassTypes";
import { download } from "@/utils/download";

const primaryButton =
	"inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50";
const outlineButton =
	"inline-flex items-center justify-center gap-2 rounded-lg border border-[#0B1020]/15 bg-white px-4 py-2.5 text-sm font-medium text-[#0B1020] transition hover:bg-slate-50 disabled:opacity-50";

export default function CareerCompassHome() {
	const router = useRouter();
	const dispatch = useAppDispatch();
	const query = useQuery();
	const { showToast } = useToastNotification();
	const { me, profileMissing, today, error } = useAppSelector((state) => state.careerCompassProfile);
	useErrorToast(error);
	const { overview, attempts } = useAppSelector((state) => state.careerCompassExam);
	const [showRedeem, setShowRedeem] = useState(false);
	const [showDelete, setShowDelete] = useState(false);
	const [starting, setStarting] = useState<string | null>(null);
	const autoStarted = useRef(false);

	useEffect(() => {
		if (!overview) dispatch(getExamOverview());
	}, [dispatch, overview]);

	// First visit: set up the profile via modal; under-18s without consent go to consent page.
	const consentOk = me ? ["granted", "not_required"].includes(me.student.consentStatus) : null;
	useEffect(() => {
		if (consentOk === false) router.replace("/consent");
	}, [consentOk, router]);

	useEffect(() => {
		if (!me || !consentOk) return;
		dispatch(getAttempts());
		dispatch(getToday());
	}, [dispatch, me, consentOk]);

	const start = async (kind: string) => {
		setStarting(kind);
		try {
			const attempt = await dispatch(createAttempt({ kind })).unwrap();
			router.push(`/exam/${attempt.id}`);
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not start the exam.", "error");
			if (me?.student.entitlement.plan === "sample_only" && kind === "full") setShowRedeem(true);
		} finally {
			setStarting(null);
		}
	};

	const openAttempt = attempts?.find((a) => a.status === "in_progress");
	const doneAttempts = attempts?.filter((a) => a.status === "complete") ?? [];
	const ready = !!(me && consentOk && overview && attempts && today);

	// ?sample=1 from the landing page starts the sample straight away.
	useEffect(() => {
		if (ready && query?.sample && !openAttempt && !doneAttempts.length && !autoStarted.current) {
			autoStarted.current = true;
			start("sample");
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ready, query]);

	// Errors are shown as a toast (useErrorToast).
	if (error) return null;
	if (profileMissing) {
		return (
			<div className="mx-auto w-full max-w-[920px] px-5 py-12">
				<ProfileSetupModal sample={!!query?.sample} onClose={() => router.push("/")} />
			</div>
		);
	}
	if (!ready || !me || !overview || !today) return <Loading />;

	const student = me.student;
	const form = overview.forms[student.stream];
	const streamName = overview.streams.find((s) => s.id === student.stream)?.name ?? student.stream;
	const isClass10 = student.classLevel === 10 || student.stream === "G10";
	const hasFull = doneAttempts.some((a) => a.kind === "full");
	const sampleOnly = student.entitlement.plan === "sample_only";
	const firstName = student.name.split(" ")[0];

	const doneSittingsCount = openAttempt
		? openAttempt.sittings.filter((s) => s.status === "done").length
		: 0;
	const totalSittingsCount = openAttempt ? openAttempt.sittings.length : form.full.sittings.length;
	const sittingPct = openAttempt
		? Math.max(8, Math.round((doneSittingsCount / Math.max(1, totalSittingsCount)) * 100))
		: 0;

	return (
		<>
			<CareerCompassTabs active="home" />
			<div className="mx-auto w-full max-w-[920px] px-5 pt-7 pb-24 md:pb-16">
				{/* ─── Greeting Header ─────────────────────────────────────────────── */}
				<motion.div
					initial={{ opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.35 }}
					className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<h1 className="text-[26px] font-bold tracking-tight text-blue-950 sm:text-[32px]">
							Hey {firstName} 👋
						</h1>
						<div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-[#5B6275]">
							<span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
								Class {student.classLevel}
							</span>
							<span className="rounded-full bg-slate-100 px-2.5 py-1 text-[#0B1020]">{streamName}</span>
							{student.entitlement.plan === "school" && (
								<span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
									School Access
								</span>
							)}
						</div>
					</div>

					{doneAttempts.length > 0 && (
						<Link
							href="/today"
							className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50/80 px-3.5 py-1.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100/80">
							<Flame className="h-4 w-4 text-amber-500" />
							<span>{today.streak.current}-day streak</span>
						</Link>
					)}
				</motion.div>

				{/* ─── Primary Exam Card ───────────────────────────────────────────── */}
				<motion.div
					initial={{ opacity: 0, y: 14 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.4, delay: 0.06 }}
					className="mt-6 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/70 via-white to-white p-6 shadow-xs">
					{openAttempt ? (
						<div>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
									<Clock className="h-3.5 w-3.5" />
									In progress · {openAttempt.kind === "full" ? "Full exam" : "Sample test"}
								</span>
								<span className="text-xs font-semibold text-[#5B6275]">
									{doneSittingsCount} of {totalSittingsCount} sittings done
								</span>
							</div>

							<h2 className="mt-3 text-[20px] font-bold text-[#0B1020] sm:text-[22px]">
								Pick up right where you left off
							</h2>
							<p className="mt-1 text-sm text-[#5B6275]">
								Your previous answers are safely saved. Finish the remaining sittings to unlock your report.
							</p>

							<div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
								<motion.div
									className="h-full rounded-full bg-blue-600"
									initial={{ width: 0 }}
									animate={{ width: `${sittingPct}%` }}
									transition={{ duration: 0.5 }}
								/>
							</div>

							<div className="mt-4 flex flex-wrap gap-2">
								{openAttempt.sittings.map((s) => (
									<span
										key={s.id}
										className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${
											s.status === "done"
												? "border-emerald-200 bg-emerald-50 text-emerald-700"
												: s.status === "active"
													? "border-blue-200 bg-blue-50 text-blue-700"
													: "border-slate-200 bg-white text-[#5B6275]"
										}`}>
										{s.status === "done" && <CheckCircle2 className="h-3.5 w-3.5" />}
										{s.id}. {s.name}
									</span>
								))}
							</div>

							<div className="mt-5">
								<Link href={`/exam/${openAttempt.id}`} className={primaryButton}>
									<Play className="h-4 w-4" />
									Continue exam
								</Link>
							</div>
						</div>
					) : hasFull ? (
						<div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
							<div>
								<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
									<CheckCircle2 className="h-3.5 w-3.5" />
									Assessment Complete
								</span>
								<h2 className="mt-3 text-[20px] font-bold text-[#0B1020] sm:text-[22px]">
									{isClass10 ? "Your Class 11 stream report is ready" : "Your career fit report is ready"}
								</h2>
								<p className="mt-1 text-sm text-[#5B6275]">
									{isClass10
										? "Explore your recommended Class 11 streams, career families, strengths, and daily skill plan."
										: "Explore your top-matched college degrees, strengths, and daily skill plan."}
								</p>
							</div>
							<div className="flex flex-wrap gap-2.5">
								<Link href="/report" className={primaryButton}>
									<Compass className="h-4 w-4" />
									Open my report
								</Link>
								{!isClass10 && (
									<Link href="/programs" className={outlineButton}>
										<GraduationCap className="h-4 w-4" />
										Programs
									</Link>
								)}
							</div>
						</div>
					) : (
						<div>
							<span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
								<Sparkles className="h-3.5 w-3.5" />
								Step 1 · Take your assessment
							</span>
							<h2 className="mt-3 text-[20px] font-bold text-[#0B1020] sm:text-[24px]">
								{isClass10 ? "Ready to find your best-fit Class 11 stream?" : "Ready to discover your best-fit courses?"}
							</h2>
							<p className="mt-1.5 max-w-[600px] text-sm leading-[22px] text-[#5B6275]">
								{form.full.items} questions across {form.full.sittings.length} short sittings. Part 1 has no timer and no
								right or wrong answers.
							</p>

							<div className="mt-5 flex flex-wrap gap-3">
								<motion.button
									type="button"
									whileTap={{ scale: 0.98 }}
									disabled={!!starting}
									onClick={() => start("full")}
									className={primaryButton}>
									{starting === "full" ? "Starting..." : `Start full exam (${form.full.minutes} min)`}
									<ArrowRight className="h-4 w-4" />
								</motion.button>
								<motion.button
									type="button"
									whileTap={{ scale: 0.98 }}
									disabled={!!starting}
									onClick={() => start("sample")}
									className={outlineButton}>
									{starting === "sample" ? "Starting..." : `Try sample test (${form.sample.minutes} min)`}
								</motion.button>
							</div>

							<div className="mt-6 grid gap-2.5 border-t border-blue-100 pt-5 sm:grid-cols-3">
								{[
									["1. Complete the exam", "Pause & resume anytime"],
									["2. Unlock your report", isClass10 ? "Class 11 streams & career paths" : "Ranked degrees & fit %"],
									["3. Build your streak", "5 min/day skill boost"],
								].map(([title, sub]) => (
									<div key={title} className="rounded-lg bg-white/80 p-3 text-xs">
										<p className="font-semibold text-[#0B1020]">{title}</p>
										<p className="mt-0.5 text-[#5B6275]">{sub}</p>
									</div>
								))}
							</div>
						</div>
					)}
				</motion.div>

				{/* ─── School Code Banner ──────────────────────────────────────────── */}
				{sampleOnly && (
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-[#FFF7E6] px-4 py-3.5 text-sm text-[#6B4700]">
						<span className="inline-flex items-center gap-2">
							<KeyRound className="h-4 w-4 shrink-0" />
							Have a school access code? Enter it to unlock the full exam for free.
						</span>
						<button
							type="button"
							onClick={() => setShowRedeem(true)}
							className="font-semibold text-blue-700 hover:underline">
							Enter code
						</button>
					</motion.div>
				)}

				{/* ─── Post-Test Streak & Daily Plan ──────────────────────────────── */}
				{doneAttempts.length > 0 && (
					<motion.div
						initial={{ opacity: 0, y: 14 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.4, delay: 0.12 }}
						className="mt-5 grid gap-4 md:grid-cols-[1.2fr_1fr]">
						<div className="rounded-2xl border border-[#0B1020]/[0.08] bg-white p-5">
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-3">
									<div className="flex size-12 items-center justify-center rounded-xl bg-amber-50 text-2xl">
										{today.streak.current ? "🔥" : "✨"}
									</div>
									<div>
										<p className="text-lg font-bold text-[#0B1020]">{today.streak.current}-day streak</p>
										<p className="text-xs text-[#5B6275]">
											Best: {today.streak.longest} · Total days: {today.streak.totalDaysDone}
										</p>
									</div>
								</div>
								<Link href="/today" className={primaryButton}>
									{today.cards.length ? "Do today's 5 min" : "Start a plan"}
								</Link>
							</div>

							{today.streak.badges?.length > 0 && (
								<div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
									{today.streak.badges.map((badge: Loose) => (
										<span
											key={badge.id ?? badge.label}
											className="inline-flex items-center gap-1 rounded-md bg-[#FFF3D6] px-2.5 py-1 text-xs font-semibold text-[#7A5200]">
											<Trophy className="h-3 w-3" />
											{badge.label}
										</span>
									))}
								</div>
							)}
						</div>

						<div className="flex flex-col justify-between rounded-2xl border border-[#0B1020]/[0.08] bg-white p-5">
							<div>
								<p className="text-sm font-semibold text-[#0B1020]">Quick Links</p>
								<p className="mt-1 text-xs text-[#5B6275]">Jump straight to your results or improvement courses.</p>
							</div>
							<div className="mt-4 grid grid-cols-2 gap-2">
								<Link href="/report" className={outlineButton}>
									View Report
								</Link>
								<Link href="/learn" className={outlineButton}>
									Improve
								</Link>
							</div>
						</div>
					</motion.div>
				)}

				{/* ─── Account & Data Settings ────────────────────────────────────── */}
				<div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0B1020]/[0.08] bg-white px-5 py-4">
					<p className="text-sm font-semibold text-[#0B1020]">Your data &amp; privacy</p>
					<div className="flex flex-wrap gap-2.5">
						<button
							type="button"
							className={outlineButton}
							onClick={async () => {
								const data = await dispatch(exportMyData()).unwrap();
								download(JSON.stringify(data, null, 2), "application/json", "my-career-compass-data.json");
							}}>
							<Download className="h-4 w-4" />
							Download my data
						</button>
						<button
							type="button"
							onClick={() => setShowDelete(true)}
							className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50">
							<Trash2 className="h-4 w-4" />
							Delete data
						</button>
					</div>
				</div>
			</div>

			{showRedeem && (
				<RedeemModal
					onClose={() => setShowRedeem(false)}
					onDone={() => {
						setShowRedeem(false);
						dispatch(getMe());
					}}
				/>
			)}

			{showDelete && (
				<SlideUpModal onClose={() => setShowDelete(false)}>
					<p className="text-[20px] font-semibold text-[#0B1020]">Delete my Career Compass data</p>
					<p className="mt-2 text-[15px] text-[#5B6275]">
						This permanently removes your Career Compass profile, answers, report and course progress. Your Edvia
						account stays.
					</p>
					<button
						type="button"
						className="mt-5 flex w-full items-center justify-center rounded-lg bg-[#C93A3A] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
						onClick={async () => {
							try {
								await dispatch(deleteAccount()).unwrap();
								router.replace("/");
								dispatch(getMe());
							} catch (err) {
								showToast((err as { message?: string }).message ?? "Could not delete.", "error");
							}
						}}>
						Delete everything
					</button>
					<button
						type="button"
						onClick={() => setShowDelete(false)}
						className="mt-3 w-full py-2 text-[15px] font-medium text-[#0B1020]">
						Cancel
					</button>
				</SlideUpModal>
			)}
		</>
	);
}
