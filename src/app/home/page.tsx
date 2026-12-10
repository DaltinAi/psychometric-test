"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Loading from "@/components/common/Loading";
import CareerCompassTabs from "@/components/career-compass/CareerCompassTabs";
import RedeemModal from "@/components/career-compass/RedeemModal";
import { useQuery } from "@/hook/useQuery";
import useToastNotification from "@/hook/useToastNotification";
import { createAttempt, getAttempts, getExamOverview } from "@/store/feature/career-compass/exam/examApi";
import { deleteAccount, exportMyData, getMe, getToday } from "@/store/feature/career-compass/profile/profileApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { download } from "@/utils/download";

const primaryButton =
	"inline-flex items-center justify-center gap-2 rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50";
const outlineButton =
	"inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#868FA2] bg-white px-5 py-[10px] text-[14px] font-medium text-[#0B1020] transition hover:bg-[#F7F9FD] disabled:opacity-50";
const card = "my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5";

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
		dispatch(getAttempts());
		dispatch(getToday());
		if (!overview) dispatch(getExamOverview());
	}, [dispatch, overview]);

	// First visit: set up the profile. Under-18s without consent: consent page.
	const consentOk = me ? ["granted", "not_required"].includes(me.student.consentStatus) : null;
	useEffect(() => {
		if (profileMissing) router.replace("/register" + (query?.sample ? "?sample=1" : ""));
		else if (consentOk === false) router.replace("/consent");
	}, [profileMissing, consentOk, query, router]);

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

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!ready || !me || !overview || !today) return <Loading />;

	const student = me.student;
	const form = overview.forms[student.stream];
	const hasFull = doneAttempts.some((a) => a.kind === "full");
	const sampleOnly = student.entitlement.plan === "sample_only";

	return (
		<>
			<CareerCompassTabs active="home" />
			<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-24 md:pb-16">
				<h1 className="text-[28px] font-bold text-[#0B1020] md:text-[34px]">Hi {student.name.split(" ")[0]} 👋</h1>
				<p className="mt-1 text-[15px] text-[#5B6275]">
					Class {student.classLevel} · {overview.streams.find((s) => s.id === student.stream)?.name}
					{student.entitlement.plan === "school" ? " · School access" : ""}
				</p>

				{openAttempt ? (
					<div className={card}>
						<p className="text-[16px] font-semibold text-[#0B1020]">Continue your {openAttempt.kind} exam</p>
						<p className="mt-1 mb-4 text-[15px] text-[#5B6275]">Your answers are saved. Pick up where you stopped.</p>
						<Link href={`/exam/${openAttempt.id}`} className={primaryButton}>
							Continue
						</Link>
					</div>
				) : (
					<div className={card}>
						<p className="text-[16px] font-semibold text-[#0B1020]">
							{hasFull ? "Your report is ready" : "Take the Career Compass exam"}
						</p>
						<p className="mt-1 text-[15px] text-[#5B6275]">
							{hasFull
								? "See your best-fit programs and your improvement plan."
								: `${form.full.items} questions in ${form.full.sittings.length} sittings. No right or wrong answers in the first part.`}
						</p>
						<div className="mt-4 flex flex-wrap gap-3">
							{hasFull ? (
								<Link href="/report" className={primaryButton}>
									Open my report
								</Link>
							) : (
								<button type="button" disabled={!!starting} onClick={() => start("full")} className={primaryButton}>
									{starting === "full" ? "Starting..." : `Start full exam (${form.full.minutes} min)`}
								</button>
							)}
							<button type="button" disabled={!!starting} onClick={() => start("sample")} className={outlineButton}>
								{starting === "sample" ? "Starting..." : `Sample test (${form.sample.minutes} min)`}
							</button>
						</div>
					</div>
				)}

				{sampleOnly && (
					<div className="my-4 rounded-[8px] bg-[#FFF7E6] px-4 py-3 text-[14px] text-[#6B4700]">
						The full exam needs a school code.{" "}
						<button
							type="button"
							onClick={() => setShowRedeem(true)}
							className="font-semibold text-[#1776F0] underline">
							Enter code
						</button>
					</div>
				)}

				{doneAttempts.length > 0 && (
					<div className={`${card} flex flex-wrap items-center justify-between gap-4`}>
						<div className="flex items-center gap-3">
							<div className="text-[34px]">{today.streak.current ? "🔥" : "✨"}</div>
							<div>
								<p className="font-semibold text-[#0B1020]">{today.streak.current}-day streak</p>
								<p className="text-[13px] text-[#5B6275]">
									Best: {today.streak.longest} · Total days: {today.streak.totalDaysDone}
								</p>
							</div>
						</div>
						<Link href="/today" className={primaryButton}>
							{today.cards.length ? "Do today's 5 minutes" : "Start a plan"}
						</Link>
					</div>
				)}

				<div className={card}>
					<p className="text-[16px] font-semibold text-[#0B1020]">Settings</p>
					<div className="mt-3 flex flex-wrap gap-3">
						<button
							type="button"
							className={outlineButton}
							onClick={async () => {
								const data = await dispatch(exportMyData()).unwrap();
								download(JSON.stringify(data, null, 2), "application/json", "my-career-compass-data.json");
							}}>
							Download my data
						</button>
						<button type="button" className={outlineButton} onClick={() => setShowDelete(true)}>
							Delete my Career Compass data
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
				<div
					className="fixed inset-0 z-[80] flex items-end justify-center bg-[#0B1020]/50 md:items-center"
					onClick={() => setShowDelete(false)}>
					<div
						className="w-full max-w-[480px] rounded-t-[12px] bg-white p-6 md:rounded-[12px]"
						onClick={(e) => e.stopPropagation()}>
						<p className="text-[20px] font-semibold text-[#0B1020]">Delete my Career Compass data</p>
						<p className="mt-2 text-[15px] text-[#5B6275]">
							This permanently removes your Career Compass profile, answers, report and course progress. Your Edvia
							account stays.
						</p>
						<button
							type="button"
							className="mt-5 flex w-full items-center justify-center rounded-[4px] bg-[#C93A3A] px-5 py-[11px] text-[14px] font-semibold text-white hover:opacity-90"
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
					</div>
				</div>
			)}
		</>
	);
}
