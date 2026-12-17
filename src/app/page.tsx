"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
	ArrowRight,
	BarChart3,
	BookOpen,
	Brain,
	CheckCircle2,
	ChevronDown,
	Clock,
	Compass,
	Flame,
	HeartHandshake,
	RotateCcw,
	ShieldCheck,
	Stethoscope,
} from "lucide-react";
import { useAuth } from "@/hook/useAuth";
import useErrorToast from "@/hook/useErrorToast";
import { getExamOverview } from "@/store/feature/career-compass/exam/examApi";
import { openAuthModal } from "@/store/feature/common/commonSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setPostAuthRedirect } from "@/utils/edviaAuthClient";

const SAMPLE_ITEMS = [
	{
		id: "A-R1",
		trait: "Hands-on Builder",
		emoji: "🛠️",
		question: "I enjoy fixing gadgets, building things, or figuring out how machines work.",
	},
	{
		id: "A-I2",
		trait: "Analytical Thinker",
		emoji: "🔬",
		question: "I like digging into why an experiment or math problem gave an unexpected result.",
	},
	{
		id: "A-S1",
		trait: "People & Mentor",
		emoji: "🤝",
		question: "I feel energized when I help a friend understand a difficult topic.",
	},
] as const;

const LIKERT_DOTS = [
	{ value: 1, label: "Disagree", size: "size-8 sm:size-9", ring: "border-rose-300 hover:border-rose-500", active: "border-rose-500 bg-rose-500" },
	{ value: 2, label: "Slightly disagree", size: "size-7 sm:size-8", ring: "border-rose-200 hover:border-rose-400", active: "border-rose-400 bg-rose-400" },
	{ value: 3, label: "Neutral", size: "size-6 sm:size-7", ring: "border-slate-300 hover:border-slate-400", active: "border-slate-500 bg-slate-500" },
	{ value: 4, label: "Slightly agree", size: "size-7 sm:size-8", ring: "border-blue-300 hover:border-blue-500", active: "border-blue-500 bg-blue-500" },
	{ value: 5, label: "Agree", size: "size-8 sm:size-9", ring: "border-blue-400 hover:border-blue-600", active: "border-blue-600 bg-blue-600" },
] as const;

const MODULES = [
	{
		icon: Compass,
		title: "Career Interests",
		meta: "48 items · Untimed",
		desc: "Maps what holds your attention across building, research, creative, social, and leadership roles.",
		tone: "bg-blue-50 text-blue-700",
	},
	{
		icon: HeartHandshake,
		title: "Values & Study Style",
		meta: "73 items · Untimed",
		desc: "Shows how you handle deadlines, structure, and what kind of work environment suits you.",
		tone: "bg-emerald-50 text-emerald-700",
	},
	{
		icon: BookOpen,
		title: "Verbal Reasoning",
		meta: "Part 2 · Timed",
		desc: "Checks how accurately you read arguments, spot assumptions, and draw conclusions.",
		tone: "bg-indigo-50 text-indigo-700",
	},
	{
		icon: BarChart3,
		title: "Numerical & Data",
		meta: "Part 2 · Timed",
		desc: "Measures comfort with ratios, tables, percentages, and quantitative logic.",
		tone: "bg-sky-50 text-sky-700",
	},
	{
		icon: Brain,
		title: "Logical & Abstract",
		meta: "Part 2 · Timed",
		desc: "Tests pattern recognition and structured problem-solving on unfamiliar questions.",
		tone: "bg-violet-50 text-violet-700",
	},
	{
		icon: Stethoscope,
		title: "Medical Subject Check",
		meta: "50 items · Bio stream",
		desc: "Helps medical aspirants compare MBBS readiness against allied health and life-science degrees.",
		tone: "bg-amber-50 text-amber-700",
	},
] as const;

const REPORT_PREVIEW = [
	{ degree: "B.Tech Computer Science & AI", fit: 92 },
	{ degree: "B.Sc. Data Science & Economics", fit: 86 },
	{ degree: "B.Des Product & Interaction Design", fit: 78 },
] as const;

const FAQS = [
	{
		q: "How long does the full assessment take?",
		a: "Around 60 minutes in total, split into 2 or 3 short sittings. Part 1 is untimed, and your progress saves automatically so you can pause anytime.",
	},
	{
		q: "Is this an IQ test or pass/fail exam?",
		a: "No. There is no pass or fail and no negative marking. It matches your interests, thinking strengths, and values to real college programs.",
	},
	{
		q: "Can I try a shorter version first?",
		a: "Yes. You can start with the 10-minute sample exam to experience the question format and preview your report.",
	},
	{
		q: "Who can see my results?",
		a: "Your report is private to your account. For students under 18, parent or guardian consent is handled before the full assessment.",
	},
] as const;

export default function CareerCompassLanding() {
	const router = useRouter();
	const dispatch = useAppDispatch();
	const { isAnonymous } = useAuth();
	const { overview, error } = useAppSelector((state) => state.careerCompassExam);
	useErrorToast(error);

	const [itemIdx, setItemIdx] = useState(0);
	const [answers, setAnswers] = useState<Record<string, number>>({});
	const [showMiniResult, setShowMiniResult] = useState(false);
	const [openFaq, setOpenFaq] = useState<number | null>(0);

	useEffect(() => {
		if (!overview) dispatch(getExamOverview());
	}, [overview, dispatch]);

	const handleStart = (sample: boolean) => {
		if (sample) {
			if (!isAnonymous) {
				router.push("/home?sample=1");
				return;
			}
			setPostAuthRedirect("/home?sample=1");
			dispatch(openAuthModal({ tab: "signup" }));
			return;
		}
		if (isAnonymous) {
			setPostAuthRedirect("/home");
			dispatch(openAuthModal({ tab: "signup" }));
		} else {
			router.push("/home");
		}
	};

	const activeItem = SAMPLE_ITEMS[itemIdx];
	const selectedVal = answers[activeItem.id];

	const pickLikert = (val: number) => {
		setAnswers((prev) => ({ ...prev, [activeItem.id]: val }));
		setTimeout(() => {
			if (itemIdx < SAMPLE_ITEMS.length - 1) {
				setItemIdx((i) => i + 1);
			} else {
				setShowMiniResult(true);
			}
		}, 220);
	};

	const resetMini = () => {
		setAnswers({});
		setItemIdx(0);
		setShowMiniResult(false);
	};

	const topTrait = useMemo(
		() =>
			SAMPLE_ITEMS.reduce((best, item) =>
				(answers[item.id] ?? 0) > (answers[best.id] ?? 0) ? item : best,
			),
		[answers],
	);

	return (
		<div className="bg-white text-[#0B1020]">
			{/* ─── Hero ───────────────────────────────────────────────────────────── */}
			<section className="relative overflow-hidden border-b border-[#0B1020]/[0.08] bg-gradient-to-b from-[#EFF5FF] via-white to-white">
				<div className="mx-auto grid max-w-[1140px] items-center gap-10 px-5 py-12 md:grid-cols-[1.15fr_1fr] md:py-20">
					<motion.div
						initial={{ opacity: 0, y: 14 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.4 }}>
						<div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700 shadow-2xs">
							<span className="size-2 rounded-full bg-blue-600" />
							For Class 11 &amp; 12 Students
						</div>

						<h1 className="mt-4 text-[32px] font-extrabold leading-[1.14] tracking-tight text-blue-950 sm:text-[44px] md:text-[50px]">
							Pick a degree that fits how you actually think.
						</h1>

						<p className="mt-4 max-w-[520px] text-[16px] leading-[26px] text-[#475569]">
							A 60-minute psychometric and aptitude exam built for Indian streams. Understand your interests,
							reasoning strengths, and study style—and see which college courses match you best.
						</p>

						<div className="mt-7 flex flex-wrap items-center gap-3">
							<motion.button
								type="button"
								whileTap={{ scale: 0.98 }}
								onClick={() => handleStart(false)}
								className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
								{isAnonymous ? "Start full exam" : "Open my dashboard"}
								<ArrowRight className="h-4 w-4" />
							</motion.button>
							{isAnonymous && (
								<motion.button
									type="button"
									whileTap={{ scale: 0.98 }}
									onClick={() => handleStart(true)}
									className="inline-flex h-11 items-center justify-center rounded-lg border border-[#0B1020]/15 bg-white px-5 text-sm font-semibold text-[#0B1020] transition hover:bg-slate-50">
									Try 10-min sample
								</motion.button>
							)}
						</div>

						<div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-medium text-[#5B6275]">
							<span className="inline-flex items-center gap-1.5">
								<Clock className="h-4 w-4 text-blue-600" />
								2–3 short sittings
							</span>
							<span className="inline-flex items-center gap-1.5">
								<Flame className="h-4 w-4 text-amber-500" />
								5-min daily streak
							</span>
							<span className="inline-flex items-center gap-1.5">
								<ShieldCheck className="h-4 w-4 text-blue-600" />
								No negative marking
							</span>
						</div>
					</motion.div>

					{/* ─── Interactive Likert Assessment Simulator ──────────────────────── */}
					<motion.div
						initial={{ opacity: 0, y: 18 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.45, delay: 0.1 }}>
						<div className="rounded-2xl border border-[#0B1020]/[0.1] bg-white p-5 shadow-[0_20px_50px_-15px_rgba(23,118,240,0.16)] sm:p-6">
							<div className="flex items-center justify-between gap-2 pb-3">
								<span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
									{showMiniResult ? "Mini Check Result" : `Try a question · ${itemIdx + 1}/${SAMPLE_ITEMS.length}`}
								</span>
								{showMiniResult ? (
									<button
										type="button"
										onClick={resetMini}
										className="inline-flex items-center gap-1 text-xs font-medium text-[#5B6275] hover:text-[#0B1020]">
										<RotateCcw className="h-3.5 w-3.5" />
										Reset
									</button>
								) : (
									<span className="text-xs text-[#64748B]">Tap a circle</span>
								)}
							</div>

							<div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
								<motion.div
									className="h-full rounded-full bg-blue-600"
									initial={false}
									animate={{ width: `${showMiniResult ? 100 : ((itemIdx + 1) / SAMPLE_ITEMS.length) * 100}%` }}
									transition={{ duration: 0.25 }}
								/>
							</div>

							<AnimatePresence mode="wait">
								{showMiniResult ? (
									<motion.div
										key="result"
										initial={{ opacity: 0, y: 8 }}
										animate={{ opacity: 1, y: 0 }}
										exit={{ opacity: 0, y: -8 }}
										transition={{ duration: 0.22 }}
										className="mt-5">
										<div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
											<p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
												Top interest from this quick check
											</p>
											<p className="mt-1.5 text-xl font-bold text-[#0B1020]">
												{topTrait.emoji} {topTrait.trait}
											</p>
											<p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
												The full exam pairs your interests with verbal, numerical, and logical reasoning to rank real
												degree matches.
											</p>
										</div>

										<button
											type="button"
											onClick={() => handleStart(true)}
											className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700">
											{isAnonymous ? "Take the 10-min sample" : "Start sample exam"}
											<ArrowRight className="h-4 w-4" />
										</button>
									</motion.div>
								) : (
									<motion.div
										key={activeItem.id}
										initial={{ opacity: 0, x: 12 }}
										animate={{ opacity: 1, x: 0 }}
										exit={{ opacity: 0, x: -12 }}
										transition={{ duration: 0.18 }}
										className="mt-5">
										<p className="min-h-[60px] text-[16px] font-semibold leading-[25px] text-[#0B1020]">
											&ldquo;{activeItem.question}&rdquo;
										</p>

										<div className="mt-6 flex items-center justify-between gap-2">
											<span className="text-[11px] font-semibold text-rose-600">Disagree</span>
											<div className="flex items-center gap-2 sm:gap-3">
												{LIKERT_DOTS.map((dot) => {
													const isSelected = selectedVal === dot.value;
													return (
														<motion.button
															key={dot.value}
															type="button"
															title={dot.label}
															aria-label={dot.label}
															whileHover={{ scale: 1.1 }}
															whileTap={{ scale: 0.9 }}
															onClick={() => pickLikert(dot.value)}
															className={`${dot.size} rounded-full border-2 transition-colors ${
																isSelected ? dot.active : `bg-white ${dot.ring}`
															}`}
														/>
													);
												})}
											</div>
											<span className="text-[11px] font-semibold text-blue-600">Agree</span>
										</div>

										<div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-[#64748B]">
											<span>Auto-saved as you go</span>
											<span>Takes ~10 min for sample</span>
										</div>
									</motion.div>
								)}
							</AnimatePresence>
						</div>
					</motion.div>
				</div>
			</section>

			{/* ─── Report & Daily Streak Visual Preview ────────────────────────────── */}
			<section className="mx-auto max-w-[1140px] px-5 py-16">
				<div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
					<motion.div
						initial={{ opacity: 0, y: 12 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true, amount: 0.25 }}
						transition={{ duration: 0.35 }}
						className="rounded-2xl border border-[#0B1020]/[0.09] bg-[#F8FAFD] p-5 sm:p-6">
						<div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
							<span className="text-xs font-bold uppercase tracking-wider text-blue-700">Sample Report View</span>
							<span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
								<Flame className="h-3.5 w-3.5" />
								Day 1 Streak Unlocked
							</span>
						</div>

						<div className="mt-4 space-y-3">
							{REPORT_PREVIEW.map((item, idx) => (
								<div key={item.degree} className="rounded-xl border border-slate-200/70 bg-white p-3.5">
									<div className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[#0B1020]">
										<span>{item.degree}</span>
										<span className="text-blue-700">{item.fit}% match</span>
									</div>
									<div className="h-2 overflow-hidden rounded-full bg-slate-100">
										<motion.div
											className="h-full rounded-full bg-blue-600"
											initial={{ width: 0 }}
											whileInView={{ width: `${item.fit}%` }}
											viewport={{ once: true }}
											transition={{ duration: 0.6, delay: 0.1 + idx * 0.08 }}
										/>
									</div>
								</div>
							))}
						</div>

						<div className="mt-4 rounded-xl border border-amber-200/70 bg-[#FFF9EB] px-4 py-3 text-xs text-[#7A5200]">
							<strong>Watch-out included:</strong> Every program match lists what to double-check before applying.
						</div>
					</motion.div>

					<div>
						<h2 className="text-[26px] font-bold leading-tight text-blue-950 sm:text-[32px]">
							A clear report you can act on—plus a 5-minute daily streak
						</h2>
						<p className="mt-3 text-[15px] leading-[25px] text-[#475569]">
							Instead of vague personality labels, you get ranked degree matches tailored to your Class 11–12 stream,
							honest trade-offs, and a 1 to 6 week micro-practice plan to build weak skills.
						</p>

						<ul className="mt-5 space-y-2.5 text-sm text-[#334155]">
							{[
								"Ranked college courses with match % and clear reasons",
								"Strengths, blind spots, and medical readiness check",
								"Daily 5-minute streak tasks and achievement badges",
							].map((point) => (
								<li key={point} className="flex items-start gap-2.5">
									<CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
									<span>{point}</span>
								</li>
							))}
						</ul>
					</div>
				</div>
			</section>

			{/* ─── 6 Psychometric Modules ─────────────────────────────────────────── */}
			<section className="border-y border-[#0B1020]/[0.08] bg-[#F8FAFD] py-16">
				<div className="mx-auto max-w-[1140px] px-5">
					<div className="max-w-[640px]">
						<h2 className="text-[26px] font-bold text-blue-950 sm:text-[30px]">What the assessment covers</h2>
						<p className="mt-1.5 text-[15px] leading-[24px] text-[#5B6275]">
							Combines untimed interest &amp; study-style scales with short timed reasoning sections.
						</p>
					</div>

					<div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{MODULES.map((mod, i) => {
							const Icon = mod.icon;
							return (
								<motion.div
									key={mod.title}
									initial={{ opacity: 0, y: 12 }}
									whileInView={{ opacity: 1, y: 0 }}
									viewport={{ once: true, amount: 0.2 }}
									transition={{ duration: 0.3, delay: i * 0.04 }}
									whileHover={{ y: -3 }}
									className="flex flex-col rounded-xl border border-[#0B1020]/[0.08] bg-white p-5 transition-shadow hover:shadow-md">
									<div className="flex items-center justify-between gap-2">
										<span className={`flex size-10 items-center justify-center rounded-lg ${mod.tone}`}>
											<Icon className="h-5 w-5" />
										</span>
										<span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#475569]">
											{mod.meta}
										</span>
									</div>
									<h3 className="mt-4 text-[16px] font-semibold text-[#0B1020]">{mod.title}</h3>
									<p className="mt-1.5 flex-1 text-sm leading-[22px] text-[#5B6275]">{mod.desc}</p>
								</motion.div>
							);
						})}
					</div>
				</div>
			</section>

			{/* ─── Streams ────────────────────────────────────────────────────────── */}
			<section className="mx-auto max-w-[1140px] px-5 py-16">
				<h2 className="text-[26px] font-bold text-blue-950 sm:text-[30px]">Pick your stream to begin</h2>
				<p className="mt-1.5 text-[15px] text-[#5B6275]">
					Questions and degree matches adapt automatically to your Class 11–12 subjects.
				</p>

				{!overview && !error && <p className="mt-6 text-sm text-[#5B6275]">Loading streams...</p>}
				{overview && (
					<div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
						{overview.streams.map((stream) => (
							<motion.button
								key={stream.id}
								type="button"
								whileHover={{ y: -2 }}
								whileTap={{ scale: 0.99 }}
								onClick={() => handleStart(false)}
								className="group rounded-xl border border-[#0B1020]/[0.08] bg-white p-5 text-left transition hover:border-blue-300 hover:shadow-sm">
								<div className="flex items-center justify-between gap-2">
									<p className="text-[16px] font-semibold text-[#0B1020] group-hover:text-blue-700">{stream.name}</p>
									<ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
								</div>
								<p className="mt-1 text-sm text-[#5B6275]">{stream.subjects}</p>
								<p className="mt-3 text-xs font-semibold text-blue-700">
									{overview.forms[stream.id].full.minutes} min full exam
								</p>
							</motion.button>
						))}
					</div>
				)}
			</section>

			{/* ─── FAQ Accordion ──────────────────────────────────────────────────── */}
			<section className="border-t border-[#0B1020]/[0.08] bg-[#F8FAFD] py-16">
				<div className="mx-auto max-w-[820px] px-5">
					<h2 className="text-center text-[24px] font-bold text-blue-950 sm:text-[28px]">
						Frequently asked questions
					</h2>
					<div className="mt-7 divide-y divide-[#0B1020]/[0.08] rounded-xl border border-[#0B1020]/[0.08] bg-white">
						{FAQS.map((faq, idx) => {
							const isOpen = openFaq === idx;
							return (
								<div key={faq.q}>
									<button
										type="button"
										aria-expanded={isOpen}
										onClick={() => setOpenFaq(isOpen ? null : idx)}
										className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-[#0B1020] hover:bg-slate-50/70">
										<span>{faq.q}</span>
										<ChevronDown
											className={`h-4 w-4 shrink-0 text-[#5B6275] transition-transform ${
												isOpen ? "rotate-180" : ""
											}`}
										/>
									</button>
									<AnimatePresence initial={false}>
										{isOpen && (
											<motion.div
												initial={{ height: 0, opacity: 0 }}
												animate={{ height: "auto", opacity: 1 }}
												exit={{ height: 0, opacity: 0 }}
												transition={{ duration: 0.2 }}
												className="overflow-hidden">
												<p className="px-5 pb-4 text-sm leading-[22px] text-[#5B6275]">{faq.a}</p>
											</motion.div>
										)}
									</AnimatePresence>
								</div>
							);
						})}
					</div>
				</div>
			</section>
		</div>
	);
}
