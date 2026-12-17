"use client";
import { Check, ChevronLeft, ChevronRight, Clock, Flag, LayoutGrid } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useRef, useState } from "react";
import Loading from "@/components/common/Loading";
import SlideUpModal from "@/components/common/SlideUpModal";
import Stimulus from "@/components/career-compass/Stimulus";
import { useAuth } from "@/hook/useAuth";
import useToastNotification from "@/hook/useToastNotification";
import {
	finishAttempt,
	getAttempt,
	saveAcademicDetails,
	saveResponses,
	startSitting,
	submitSitting,
} from "@/store/feature/career-compass/exam/examApi";
import { resetActiveSession, setAnswer, setCurrentIndex } from "@/store/feature/career-compass/exam/examSlice";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { AnswerMap, Attempt, Sitting } from "@/store/types/careerCompassTypes";

const LIKERT: Record<string, string[]> = {
	frequency: ["Not at all", "A little", "Somewhat", "Quite a lot", "Very much"],
	agree: ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"],
};
// Scale from "not at all" (cool) to "very much" (brand blue).
const LIKERT_COLORS = ["#94A3B8", "#7C9CC9", "#5B8BE0", "#3478E8", "#1464D0"];
const primaryButton =
	"inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50";
const outlineButton =
	"inline-flex items-center justify-center gap-2 rounded-lg border border-[#0B1020]/15 bg-white px-4 py-2 text-sm font-medium text-[#0B1020] transition hover:bg-slate-50 disabled:opacity-40";
const inputClass =
	"w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]";

export default function CareerCompassExam({ params }: { params: Promise<{ id: string }> }) {
	const { id } = use(params);
	const router = useRouter();
	const dispatch = useAppDispatch();
	const { attempt, attemptLoading, activeSession, error } = useAppSelector((state) => state.careerCompassExam);
	useErrorToast(error);

	const load = useCallback(() => {
		dispatch(resetActiveSession());
		dispatch(getAttempt(id));
	}, [id, dispatch]);

	useEffect(() => {
		load();
	}, [load]);

	const current = attempt?.id === id ? attempt : null;
	useEffect(() => {
		if (current?.status === "complete") router.replace(`/report/${id}`);
	}, [current, id, router]);

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!current || attemptLoading || current.status === "complete") return <Loading />;
	if (activeSession?.attemptId === id) return <ExamRunner attemptId={id} onDone={load} />;

	const nextSitting = current.sittings.find((s) => s.status === "ready" || s.status === "active");
	return nextSitting ? <SittingIntro attempt={current} sitting={nextSitting} /> : <ExamFinish attempt={current} />;
}

const SittingIntro = ({ attempt, sitting }: { attempt: Attempt; sitting: Sitting }) => {
	const dispatch = useAppDispatch();
	const { isAnonymous } = useAuth();
	const { showToast } = useToastNotification();
	const [loading, setLoading] = useState(false);

	const handleStart = async () => {
		setLoading(true);
		try {
			await dispatch(startSitting({ attemptId: attempt.id, sittingId: sitting.id })).unwrap();
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not start this sitting.", "error");
			setLoading(false);
		}
	};

	return (
		<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-16">
			<div className="no-print mb-4 flex items-center justify-between gap-3">
				<div className="flex flex-wrap gap-2">
					{attempt.sittings.map((s) => (
						<span
							key={s.id}
							className={`rounded-full bg-[#E8F1FD] px-3 py-0.5 text-[13px] font-semibold text-[#1464D0] ${s.id === sitting.id ? "" : "opacity-50"}`}>
							{s.id}. {s.name}
						</span>
					))}
				</div>
				<Link href={isAnonymous ? "/" : "/home"} className="text-[14px] font-medium text-[#1776F0] hover:underline">
					Save and exit
				</Link>
			</div>
			<div className="rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-7">
				<h1 className="text-[28px] font-bold text-[#0B1020]">{sitting.name}</h1>
				<p className="mt-2 text-[15px] leading-[24px] text-[#0B1020]">{sitting.intro}</p>
				<p className="mt-2 text-[15px] text-[#5B6275]">
					{sitting.items} questions · about {sitting.minutes} minutes{sitting.timed ? " · timed" : " · no time limit"}
				</p>
				{sitting.timed ? (
					<p className="mt-3 rounded-[8px] bg-[#FFF7E6] px-4 py-3 text-[14px] text-[#6B4700]">
						The clock starts when you press Begin and keeps running even if you leave. Answer what you can; there is no
						negative marking.
					</p>
				) : (
					<p className="mt-2 text-[15px] text-[#5B6275]">
						Your answers save automatically. You can stop and resume any time.
					</p>
				)}
				<button type="button" disabled={loading} onClick={handleStart} className={`${primaryButton} mt-5 w-full`}>
					{loading ? "Loading..." : sitting.status === "active" ? "Resume" : "Begin"}
				</button>
			</div>
		</div>
	);
};

const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const ExamRunner = ({ attemptId, onDone }: { attemptId: string; onDone: () => void }) => {
	const dispatch = useAppDispatch();
	const { isAnonymous } = useAuth();
	const session = useAppSelector((state) => state.careerCompassExam.activeSession)!;
	const answers = useAppSelector((state) => state.careerCompassExam.answers);
	const index = useAppSelector((state) => state.careerCompassExam.currentIndex);
	const { items, sitting } = session;

	const [showReview, setShowReview] = useState(false);
	const [showMobileMap, setShowMobileMap] = useState(false);
	const [, setTick] = useState(0);
	// Answers not yet saved; sent every 6 seconds and when leaving the page.
	const pending = useRef<AnswerMap>({});
	const shownAt = useRef(Date.now());
	const closed = useRef(false);
	const [{ skew, deadline }] = useState(() => ({
		skew: Date.parse(session.serverTime) - Date.now(),
		deadline: session.deadline ? Date.parse(session.deadline) : null,
	}));
	const secondsLeft = () => (deadline ? Math.max(0, Math.round((deadline - (Date.now() + skew)) / 1000)) : 0);

	const flush = useCallback(async () => {
		const batch = { ...pending.current };
		if (!Object.keys(batch).length) return;
		pending.current = {};
		try {
			await dispatch(saveResponses({ attemptId, answers: batch })).unwrap();
		} catch {
			pending.current = { ...batch, ...pending.current };
		}
	}, [attemptId, dispatch]);

	const submit = useCallback(async () => {
		if (closed.current) return;
		closed.current = true;
		await flush();
		// "Already submitted" is fine.
		await dispatch(submitSitting({ attemptId, sittingId: sitting.id }));
		onDone();
	}, [attemptId, sitting.id, flush, dispatch, onDone]);

	// Clock and autosave.
	useEffect(() => {
		const clock = setInterval(() => {
			if (deadline && secondsLeft() <= 0) submit();
			else setTick((t) => t + 1);
		}, 1000);
		const autosave = setInterval(flush, 6000);
		return () => {
			clearInterval(clock);
			clearInterval(autosave);
			flush();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const goTo = useCallback(
		(i: number) => {
			dispatch(setCurrentIndex(i));
			shownAt.current = Date.now();
		},
		[dispatch],
	);

	// Some questions have their own time limit (speed pairs).
	const item = items[index];
	const [itemSecondsLeft, setItemSecondsLeft] = useState<number | null>(null);
	useEffect(() => {
		if (!item.timeLimitSec) return setItemSecondsLeft(null);
		let left = item.timeLimitSec;
		setItemSecondsLeft(left);
		const timer = setInterval(() => {
			if (closed.current) return clearInterval(timer);
			left--;
			setItemSecondsLeft(left);
			if (left <= 0) {
				clearInterval(timer);
				if (index + 1 < items.length) goTo(index + 1);
			}
		}, 1000);
		return () => clearInterval(timer);
	}, [index, item.timeLimitSec, items.length, goTo]);

	const selected = answers[item.id]?.a;
	const choose = (value: number) => {
		const ms = Date.now() - shownAt.current;
		dispatch(setAnswer({ itemId: item.id, a: value, ms }));
		pending.current[item.id] = { a: value, ms };
		if (index < items.length - 1) setTimeout(() => goTo(index + 1), 220);
	};

	const answeredCount = Object.keys(answers).length;
	const unanswered = items.map((x, i) => [x, i] as const).filter(([x]) => answers[x.id] == null);
	const left = secondsLeft();

	const percent = Math.round((100 * answeredCount) / items.length);
	const isLast = index === items.length - 1;
	const scale = LIKERT[item.scaleType] || LIKERT.agree;

	return (
		<>
			<div className="sticky top-16 z-30 border-b border-[#0B1020]/[0.08] bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-5">
				<div className="mx-auto max-w-[1100px]">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex min-w-0 items-center gap-2.5">
							<span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-700">
								{sitting.name}
							</span>
							<p className="truncate text-sm font-semibold text-[#0B1020] sm:text-[15px]">{item._sec}</p>
						</div>
						<div className="flex items-center gap-2">
							{deadline && (
								<span
									className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums sm:text-sm ${
										left < 120 ? "animate-pulse bg-red-50 text-red-600" : "bg-amber-50 text-amber-800"
									}`}>
									<Clock className="size-3.5" />
									{formatTime(left)}
								</span>
							)}
							<Link
								href={isAnonymous ? "/" : "/home"}
								className="rounded-lg border border-[#0B1020]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1020] transition hover:bg-slate-50">
								Save &amp; exit
							</Link>
						</div>
					</div>
					<div className="mt-2.5 flex items-center gap-3">
						<div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
							<div
								className="h-full rounded-full bg-blue-600 transition-[width] duration-300"
								style={{ width: `${Math.max(2, percent)}%` }}
							/>
						</div>
						<span className="text-xs font-semibold tabular-nums text-[#5B6275]">
							{answeredCount}/{items.length} · {percent}%
						</span>
					</div>
				</div>
			</div>

			<div className="mx-auto grid w-full max-w-[1100px] items-start gap-6 px-4 pt-5 pb-28 sm:px-5 lg:grid-cols-[1fr_290px] lg:pt-6 lg:pb-16">
				<div className="rounded-2xl border border-[#0B1020]/[0.08] bg-white p-5 shadow-xs sm:p-6 md:p-7">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
							Question {index + 1} of {items.length}
						</span>
						{itemSecondsLeft != null && (
							<span
								className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
									itemSecondsLeft <= 5 ? "bg-[#FDECEC] text-[#C93A3A]" : "bg-[#FFF7E6] text-[#6B4700]"
								}`}>
								<Clock className="size-3.5" />
								{itemSecondsLeft}s
							</span>
						)}
					</div>

					<AnimatePresence mode="wait">
						<motion.div
							key={item.id}
							initial={{ opacity: 0, y: 6 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -6 }}
							transition={{ duration: 0.16 }}>
							{item.type === "forced" && (
								<p className="mt-4 text-sm font-medium text-[#5B6275]">Pick the one that matters more to you.</p>
							)}
							<h2 className="mt-4 text-[18px] font-semibold leading-[27px] text-[#0B1020] sm:text-[20px] sm:leading-[30px]">
								{item.text}
							</h2>
							<Stimulus s={item.stimulus} />

							{item.type === "likert" ? (
								<div className="mt-8">
									<div className="flex items-center justify-between gap-2 sm:justify-center sm:gap-5">
										<span className="text-xs font-semibold text-rose-600 sm:text-sm">
											{scale[0]}
										</span>
										<div className="flex items-center gap-2.5 sm:gap-4">
											{scale.map((label, i) => {
												const val = i + 1;
												const isSelected = selected === val;
												const sizeClass =
													i === 0 || i === 4
														? "size-10 sm:size-12"
														: i === 1 || i === 3
															? "size-9 sm:size-10"
															: "size-8 sm:size-9";
												const ringClass =
													i <= 1
														? isSelected
															? "border-rose-500 bg-rose-500 text-white shadow-[0_0_0_4px_rgba(244,63,94,0.15)]"
															: "border-rose-300 bg-white hover:border-rose-500"
														: i === 2
															? isSelected
																? "border-slate-500 bg-slate-500 text-white shadow-[0_0_0_4px_rgba(100,116,139,0.15)]"
																: "border-slate-300 bg-white hover:border-slate-500"
															: isSelected
																? "border-blue-600 bg-blue-600 text-white shadow-[0_0_0_4px_rgba(37,99,235,0.15)]"
																: "border-blue-300 bg-white hover:border-blue-600";
												return (
													<motion.button
														key={val}
														type="button"
														title={label}
														aria-label={label}
														whileHover={{ scale: 1.08 }}
														whileTap={{ scale: 0.92 }}
														onClick={() => choose(val)}
														className={`flex items-center justify-center rounded-full border-2 transition-colors ${sizeClass} ${ringClass}`}>
														{isSelected && <Check className="size-4 sm:size-5" />}
													</motion.button>
												);
											})}
										</div>
										<span className="text-xs font-semibold text-blue-600 sm:text-sm">
											{scale[4]}
										</span>
									</div>
									<p className="mt-4 min-h-[20px] text-center text-xs font-medium text-[#5B6275]">
										{selected != null ? scale[selected - 1] : "Tap a circle to answer"}
									</p>
								</div>
							) : (
								<div className="mt-6 space-y-2.5">
									{item.options.map((option: string, i: number) => {
										const isSelected = selected === i;
										return (
											<button
												key={i}
												type="button"
												onClick={() => choose(i)}
												className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left text-[14px] transition sm:px-4 sm:py-3 sm:text-[15px] ${
													isSelected
														? "border-blue-600 bg-blue-50/70 font-semibold text-[#0B1020] shadow-xs"
														: "border-[#0B1020]/[0.08] bg-white text-[#0B1020] hover:border-blue-300 hover:bg-slate-50"
												}`}>
												<span
													className={`flex size-7 flex-none items-center justify-center rounded-full text-xs font-bold sm:size-8 ${
														isSelected ? "bg-blue-600 text-white" : "bg-[#F0F4FB] text-[#5B6275]"
													}`}>
													{isSelected ? <Check className="size-4" /> : String.fromCharCode(65 + i)}
												</span>
												<span className="flex-1">{option}</span>
											</button>
										);
									})}
								</div>
							)}
						</motion.div>
					</AnimatePresence>

					<div className="mt-8 hidden items-center justify-between gap-3 border-t border-[#0B1020]/[0.08] pt-5 lg:flex">
						<button type="button" disabled={index === 0} onClick={() => goTo(index - 1)} className={outlineButton}>
							<ChevronLeft className="size-4" />
							Previous
						</button>
						{isLast ? (
							<button
								type="button"
								onClick={() => {
									flush();
									setShowReview(true);
								}}
								className={primaryButton}>
								<Flag className="size-4" />
								Review and submit
							</button>
						) : (
							<button
								type="button"
								onClick={() => goTo(index + 1)}
								className={selected == null ? outlineButton : primaryButton}>
								{selected == null ? "Skip" : "Next"}
								<ChevronRight className="size-4" />
							</button>
						)}
					</div>
				</div>

				<aside className="hidden h-fit rounded-2xl border border-[#0B1020]/[0.08] bg-white p-4 lg:sticky lg:top-40 lg:block">
					<div className="flex items-center justify-between">
						<p className="text-sm font-semibold text-[#0B1020]">Question map</p>
						<span className="text-xs font-medium text-[#5B6275]">
							{answeredCount}/{items.length}
						</span>
					</div>
					<div className="mt-3 grid max-h-[260px] grid-cols-6 gap-1.5 overflow-y-auto pr-1">
						{items.map((x, i) => (
							<button
								key={x.id}
								type="button"
								aria-label={`Question ${i + 1}`}
								onClick={() => goTo(i)}
								className={`flex aspect-square items-center justify-center rounded-md text-[11px] font-semibold transition ${
									i === index
										? "bg-[#0B1020] text-white ring-2 ring-blue-600 ring-offset-1"
										: answers[x.id]
											? "bg-blue-600 text-white hover:opacity-90"
											: "bg-[#F0F4FB] text-[#5B6275] hover:bg-[#E1E8F3]"
								}`}>
								{i + 1}
							</button>
						))}
					</div>
					<div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5B6275]">
						<span className="inline-flex items-center gap-1.5">
							<span className="size-2.5 rounded-[3px] bg-blue-600" />
							Answered
						</span>
						<span className="inline-flex items-center gap-1.5">
							<span className="size-2.5 rounded-[3px] bg-[#F0F4FB] ring-1 ring-[#E1E8F3]" />
							Not yet
						</span>
						<span className="inline-flex items-center gap-1.5">
							<span className="size-2.5 rounded-[3px] bg-[#0B1020]" />
							Current
						</span>
					</div>
					<button
						type="button"
						onClick={() => {
							flush();
							setShowReview(true);
						}}
						className={`${outlineButton} mt-5 w-full`}>
						<Flag className="size-4" />
						Review and submit
					</button>
					<p className="mt-3 text-xs leading-[18px] text-[#5B6275]">
						Answers save automatically.{" "}
						{sitting.timed ? "The timer keeps running if you leave." : "You can stop and come back any time."}
					</p>
				</aside>
			</div>

			{/* ─── Mobile Floating Exam Controls ─────────────────────────────────── */}
			<div className="no-print fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex items-center justify-between gap-2 rounded-2xl border border-[#0B1020]/[0.1] bg-white/95 px-2.5 py-2 shadow-[0_12px_32px_-8px_rgba(11,16,32,0.18)] backdrop-blur-md lg:hidden">
				<button
					type="button"
					disabled={index === 0}
					onClick={() => goTo(index - 1)}
					className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-[#0B1020]/15 bg-white px-3 text-xs font-semibold text-[#0B1020] disabled:opacity-40">
					<ChevronLeft className="size-4" />
					Prev
				</button>
				<button
					type="button"
					onClick={() => setShowMobileMap(true)}
					className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3.5 text-xs font-semibold text-[#0B1020]">
					<LayoutGrid className="size-4 text-blue-600" />
					{index + 1}/{items.length}
				</button>
				{isLast ? (
					<button
						type="button"
						onClick={() => {
							flush();
							setShowReview(true);
						}}
						className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white">
						<Flag className="size-3.5" />
						Submit
					</button>
				) : (
					<button
						type="button"
						onClick={() => goTo(index + 1)}
						className={`inline-flex h-10 items-center justify-center gap-1 rounded-xl px-4 text-xs font-semibold ${
							selected == null
								? "border border-[#0B1020]/15 bg-white text-[#0B1020]"
								: "bg-blue-600 text-white"
						}`}>
						{selected == null ? "Skip" : "Next"}
						<ChevronRight className="size-4" />
					</button>
				)}
			</div>

			{showMobileMap && (
				<SlideUpModal onClose={() => setShowMobileMap(false)}>
					<div className="flex items-center justify-between">
						<p className="text-lg font-semibold text-[#0B1020]">Question map</p>
						<span className="text-xs font-medium text-[#5B6275]">
							{answeredCount}/{items.length} answered
						</span>
					</div>
					<div className="mt-4 grid max-h-[50dvh] grid-cols-6 gap-2 overflow-y-auto pr-1 sm:grid-cols-8">
						{items.map((x, i) => (
							<button
								key={x.id}
								type="button"
								aria-label={`Question ${i + 1}`}
								onClick={() => {
									setShowMobileMap(false);
									goTo(i);
								}}
								className={`flex aspect-square items-center justify-center rounded-lg text-xs font-semibold transition ${
									i === index
										? "bg-[#0B1020] text-white ring-2 ring-blue-600 ring-offset-1"
										: answers[x.id]
											? "bg-blue-600 text-white"
											: "bg-[#F0F4FB] text-[#5B6275]"
								}`}>
								{i + 1}
							</button>
						))}
					</div>
					<button
						type="button"
						onClick={() => {
							setShowMobileMap(false);
							flush();
							setShowReview(true);
						}}
						className={`${primaryButton} mt-5 w-full`}>
						<Flag className="size-4" />
						Review and submit
					</button>
					<button
						type="button"
						onClick={() => setShowMobileMap(false)}
						className="mt-2 w-full py-2 text-sm font-medium text-[#0B1020]">
						Close
					</button>
				</SlideUpModal>
			)}

			{showReview && (
				<SlideUpModal onClose={() => setShowReview(false)}>
					<p className="text-[20px] font-semibold text-[#0B1020]">Ready to submit?</p>
					{unanswered.length ? (
						<p className="mt-3 rounded-[8px] bg-[#FFF7E6] px-4 py-3 text-[14px] text-[#6B4700]">
							{unanswered.length} question{unanswered.length > 1 ? "s" : ""} not answered. Unanswered questions count
							as zero in the thinking-skills sitting.
						</p>
					) : (
						<p className="mt-3 rounded-[8px] bg-[#E6F6ED] px-4 py-3 text-[14px] text-[#145C35]">
							All questions answered.
						</p>
					)}
					{unanswered.length > 0 && (
						<button
							type="button"
							onClick={() => {
								setShowReview(false);
								goTo(unanswered[0][1]);
							}}
							className={`${outlineButton} mt-4 w-full`}>
							Go to first unanswered
						</button>
					)}
					<button type="button" onClick={submit} className={`${primaryButton} mt-3 w-full`}>
						Submit this sitting
					</button>
					<button
						type="button"
						onClick={() => setShowReview(false)}
						className="mt-3 w-full py-2 text-[15px] font-medium text-[#0B1020]">
						Cancel
					</button>
				</SlideUpModal>
			)}
		</>
	);
};

const ExamFinish = ({ attempt }: { attempt: Attempt }) => {
	const router = useRouter();
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const needsAcademic = attempt.kind === "full" && ["MED", "SUPERMED"].includes(attempt.stream);
	const [pcbPercent, setPcbPercent] = useState("");
	const [neetMock, setNeetMock] = useState("");
	const [budget, setBudget] = useState("");
	const [loading, setLoading] = useState(false);

	const handleFinish = async () => {
		setLoading(true);
		try {
			if (needsAcademic && (pcbPercent || neetMock || budget)) {
				await dispatch(
					saveAcademicDetails({
						attemptId: attempt.id,
						pcbPercent: pcbPercent || undefined,
						neetMock: neetMock || undefined,
						budget: budget || undefined,
					}),
				).unwrap();
			}
			await dispatch(finishAttempt(attempt.id)).unwrap();
			router.push(`/report/${attempt.id}`);
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not build your report.", "error");
			setLoading(false);
		}
	};

	return (
		<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-16">
			<div className="rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-7">
				<h1 className="text-[28px] font-bold text-[#0B1020]">All sittings done 🎉</h1>
				<p className="mt-2 text-[15px] text-[#0B1020]">Your report is ready to build.</p>
				{needsAcademic && (
					<>
						<p className="mt-6 text-[16px] font-semibold text-[#0B1020]">
							Optional: make your medical check more accurate
						</p>
						<p className="mt-1 text-[15px] text-[#5B6275]">
							Your marks stay private and are only used for your report.
						</p>
						<label className="mb-1.5 mt-4 block text-[14px] font-semibold text-[#0B1020]">
							PCB marks in Class 11 or 12 (%)
						</label>
						<input
							className={inputClass}
							type="number"
							min={0}
							max={100}
							placeholder="e.g. 82"
							value={pcbPercent}
							onChange={(e) => setPcbPercent(e.target.value)}
						/>
						<label className="mb-1.5 mt-4 block text-[14px] font-semibold text-[#0B1020]">
							Latest NEET mock score (out of 720)
						</label>
						<input
							className={inputClass}
							type="number"
							min={0}
							max={720}
							placeholder="e.g. 540"
							value={neetMock}
							onChange={(e) => setNeetMock(e.target.value)}
						/>
						<label className="mb-1.5 mt-4 block text-[14px] font-semibold text-[#0B1020]">Budget</label>
						<select className={inputClass} value={budget} onChange={(e) => setBudget(e.target.value)}>
							<option value="">Prefer not to say</option>
							<option value="govt_only">Government seats only</option>
							<option value="private_ok">Private is fine</option>
							<option value="abroad_ok">Abroad is also an option</option>
						</select>
					</>
				)}
				<button type="button" disabled={loading} onClick={handleFinish} className={`${primaryButton} mt-6 w-full`}>
					{loading ? "Building your report..." : "See my report"}
				</button>
			</div>
		</div>
	);
};
