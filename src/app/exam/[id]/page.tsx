"use client";
import { Check, ChevronLeft, ChevronRight, Clock, Flag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useRef, useState } from "react";
import Loading from "@/components/common/Loading";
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
	"inline-flex items-center justify-center gap-2 rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50";
const outlineButton =
	"inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#868FA2] bg-white px-4 py-[8px] text-[14px] font-medium text-[#0B1020] transition hover:bg-[#F7F9FD] disabled:opacity-40";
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
	const session = useAppSelector((state) => state.careerCompassExam.activeSession)!;
	const answers = useAppSelector((state) => state.careerCompassExam.answers);
	const index = useAppSelector((state) => state.careerCompassExam.currentIndex);
	const { items, sitting } = session;

	const [showReview, setShowReview] = useState(false);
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
			<div className="sticky top-[72px] z-30 bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-4 text-white shadow-[0_8px_24px_-12px_rgba(20,100,208,0.6)]">
				<div className="mx-auto max-w-[1100px]">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="min-w-0">
							<p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-white/70">{sitting.name}</p>
							<p className="truncate text-[16px] font-semibold">{item._sec}</p>
						</div>
						<div className="flex items-center gap-2">
							{deadline && (
								<span
									className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[15px] font-bold tabular-nums ${
										left < 120 ? "animate-pulse bg-[#C93A3A] text-white" : "bg-white/15 text-white"
									}`}>
									<Clock className="size-4" />
									{formatTime(left)}
								</span>
							)}
							<Link
								href="/home"
								className="rounded-full border border-white/40 px-3 py-1 text-[13px] font-semibold text-white transition hover:bg-white/10">
								Save &amp; exit
							</Link>
						</div>
					</div>
					<div className="mt-3 flex items-center gap-3">
						<div className="h-2 flex-1 overflow-hidden rounded-full bg-white/20">
							<div
								className="h-full rounded-full bg-white transition-[width] duration-300"
								style={{ width: `${Math.max(2, percent)}%` }}
							/>
						</div>
						<span className="text-[13px] font-semibold tabular-nums text-white/90">
							{answeredCount}/{items.length} · {percent}%
						</span>
					</div>
				</div>
			</div>

			<div className="mx-auto grid w-full max-w-[1100px] gap-6 px-5 pt-6 pb-16 lg:grid-cols-[1fr_300px]">
				<div className="rounded-[12px] border border-[#0B1020]/[0.08] bg-white p-5 shadow-[0_12px_40px_-24px_rgba(11,16,32,0.25)] md:p-8">
					<div className="flex items-center justify-between gap-3">
						<span className="rounded-full bg-[#E8F1FD] px-3 py-1 text-[13px] font-semibold text-[#1464D0]">
							Question {index + 1} of {items.length}
						</span>
						{itemSecondsLeft != null && (
							<span
								className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold tabular-nums ${
									itemSecondsLeft <= 5 ? "bg-[#FDECEC] text-[#C93A3A]" : "bg-[#FFF7E6] text-[#6B4700]"
								}`}>
								<Clock className="size-3.5" />
								{itemSecondsLeft}s
							</span>
						)}
					</div>

					{item.type === "forced" && (
						<p className="mt-5 text-[14px] font-medium text-[#5B6275]">Pick the one that matters more to you.</p>
					)}
					<h2 className="mt-4 text-[20px] font-semibold leading-[30px] text-[#0B1020] md:text-[22px]">{item.text}</h2>
					<Stimulus s={item.stimulus} />

					{item.type === "likert" ? (
						<div className="mt-6 grid gap-2 sm:grid-cols-5">
							{scale.map((label, i) => {
								const isSelected = selected === i + 1;
								return (
									<button
										key={i}
										type="button"
										onClick={() => choose(i + 1)}
										className={`flex items-center gap-3 rounded-[10px] border-2 px-4 py-3 text-left transition sm:flex-col sm:gap-2 sm:px-2 sm:py-4 sm:text-center ${
											isSelected
												? "border-[#1776F0] bg-[#E8F1FD] shadow-[0_8px_20px_-12px_rgba(23,118,240,0.8)]"
												: "border-[#0B1020]/[0.08] bg-white hover:-translate-y-0.5 hover:border-[#1776F0]/40"
										}`}>
										<span
											className="flex size-9 flex-none items-center justify-center rounded-full text-[15px] font-bold text-white"
											style={{ background: LIKERT_COLORS[i] }}>
											{isSelected ? <Check className="size-4" /> : i + 1}
										</span>
										<span
											className={`text-[13px] leading-[17px] ${isSelected ? "font-semibold text-[#0B1020]" : "text-[#5B6275]"}`}>
											{label}
										</span>
									</button>
								);
							})}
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
										className={`flex min-h-[56px] w-full items-center gap-3 rounded-[10px] border-2 px-4 py-3 text-left text-[15px] transition ${
											isSelected
												? "border-[#1776F0] bg-[#E8F1FD] font-semibold text-[#0B1020] shadow-[0_8px_20px_-12px_rgba(23,118,240,0.8)]"
												: "border-[#0B1020]/[0.08] bg-white text-[#0B1020] hover:border-[#1776F0]/40 hover:bg-[#F7F9FD]"
										}`}>
										<span
											className={`flex size-8 flex-none items-center justify-center rounded-full text-[13px] font-bold ${
												isSelected ? "bg-[#1776F0] text-white" : "bg-[#F0F4FB] text-[#5B6275]"
											}`}>
											{isSelected ? <Check className="size-4" /> : String.fromCharCode(65 + i)}
										</span>
										<span className="flex-1">{option}</span>
									</button>
								);
							})}
						</div>
					)}

					<div className="mt-8 flex items-center justify-between gap-3 border-t border-[#0B1020]/[0.08] pt-5">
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

				<aside className="h-fit rounded-[12px] border border-[#0B1020]/[0.08] bg-white p-5 lg:sticky lg:top-[180px]">
					<p className="text-[14px] font-semibold text-[#0B1020]">Question map</p>
					<div className="mt-3 grid max-h-[320px] grid-cols-8 gap-1.5 overflow-y-auto pr-1 lg:grid-cols-6">
						{items.map((x, i) => (
							<button
								key={x.id}
								type="button"
								aria-label={`Question ${i + 1}`}
								onClick={() => goTo(i)}
								className={`flex aspect-square items-center justify-center rounded-[6px] text-[12px] font-semibold transition ${
									i === index
										? "bg-[#0B1020] text-white"
										: answers[x.id]
											? "bg-[#1776F0] text-white hover:opacity-90"
											: "bg-[#F0F4FB] text-[#5B6275] hover:bg-[#E1E8F3]"
								}`}>
								{i + 1}
							</button>
						))}
					</div>
					<div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#5B6275]">
						<span className="inline-flex items-center gap-1.5">
							<span className="size-2.5 rounded-[3px] bg-[#1776F0]" />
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
					<p className="mt-3 text-[12px] leading-[18px] text-[#5B6275]">
						Answers save automatically.{" "}
						{sitting.timed ? "The timer keeps running if you leave." : "You can stop and come back any time."}
					</p>
				</aside>
			</div>

			{showReview && (
				<div
					className="fixed inset-0 z-[80] flex items-end justify-center bg-[#0B1020]/50 md:items-center"
					onClick={() => setShowReview(false)}>
					<div
						className="w-full max-w-[480px] rounded-t-[12px] bg-white p-6 md:rounded-[12px]"
						onClick={(e) => e.stopPropagation()}>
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
					</div>
				</div>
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
