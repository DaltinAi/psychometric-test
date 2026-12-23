"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight, Flame, Printer, Sparkles, Trophy } from "lucide-react";
import Loading from "@/components/common/Loading";
import SlideUpModal from "@/components/common/SlideUpModal";
import CareerCompassTabs from "@/components/career-compass/CareerCompassTabs";
import InterestRadar from "@/components/career-compass/InterestRadar";
import { useAuth } from "@/hook/useAuth";
import useToastNotification from "@/hook/useToastNotification";
import { getToday, requestCounsellorCall } from "@/store/feature/career-compass/profile/profileApi";
import { getReport, getReportLink } from "@/store/feature/career-compass/report/reportApi";
import { openAuthModal } from "@/store/feature/common/commonSlice";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Loose } from "@/store/types/careerCompassTypes";
import { resolveCompassUrl } from "@/utils/careerCompassAxiosInstance";

type Section = "programs" | "streams" | "careers" | "you" | "medical" | "improve";
const SECTION_NAMES: Record<Section, string> = {
	programs: "Best-fit programs",
	streams: "Class 11 streams",
	careers: "Career paths",
	you: "About you",
	medical: "Medical check",
	improve: "Improve",
};
const LIGHT: Record<string, string> = { green: "#1a9b55", amber: "#d98a00", red: "#c93a3a", grey: "#8a94a6" };

const card = "my-4 rounded-xl border border-[#0B1020]/[0.08] bg-white p-5 sm:p-6";
const primaryButton =
	"inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50";
const outlineButton =
	"inline-flex items-center justify-center gap-2 rounded-lg border border-[#0B1020]/15 bg-white px-4 py-2 text-sm font-medium text-[#0B1020] transition hover:bg-slate-50";
const note = "my-3 flex items-start gap-2 rounded-lg border border-amber-200/70 bg-[#FFF9EB] px-4 py-3 text-sm text-[#6B4700]";

const ProgressBar = ({ pct }: { pct: number }) => (
	<div className="h-2 overflow-hidden rounded-full bg-slate-100">
		<motion.div
			className="h-full rounded-full bg-blue-600"
			initial={{ width: 0 }}
			animate={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
			transition={{ duration: 0.5 }}
		/>
	</div>
);

// The student's career report: one attempt, or the latest when attemptId is not given.
const ReportView = ({ attemptId }: { attemptId?: string }) => {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const { isAnonymous } = useAuth();
	const { report: data, noReport, loading, error } = useAppSelector((state) => state.careerCompassReport);
	const { me, today } = useAppSelector((state) => state.careerCompassProfile);
	useErrorToast(error);
	const [section, setSection] = useState<Section | null>(null);
	const [showCallRequest, setShowCallRequest] = useState(false);

	useEffect(() => {
		dispatch(getReport(attemptId));
		if (!isAnonymous && !today) dispatch(getToday());
	}, [attemptId, isAnonymous, today, dispatch]);

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (noReport)
		return (
			<>
				{!isAnonymous && <CareerCompassTabs active="report" />}
				<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-24">
					<div className={card}>
						<p className="text-[20px] font-semibold text-[#0B1020]">No report yet</p>
						<p className="mt-1 mb-4 text-[15px] text-[#5B6275]">Take the exam to get your report.</p>
						<Link href={isAnonymous ? "/" : "/home"} className={primaryButton}>
							Go to exam
						</Link>
					</div>
				</div>
			</>
		);
	if (!data || loading) return <Loading />;

	const report = data.report;
	const streak = today?.streak;
	const isJunior =
		report.stream === "G10" ||
		Boolean(report.junior) ||
		me?.student?.classLevel === 10 ||
		me?.student?.stream === "G10";
	const sections = (
		isJunior
			? ["streams", "careers", "you", "improve"]
			: ["programs", "you", ...(report.medical ? ["medical"] : []), "improve"]
	) as Section[];
	const activeSection = section && sections.includes(section) ? section : sections[0];

	const openPrintView = async () => {
		try {
			const link = await dispatch(getReportLink(data.attemptId)).unwrap();
			window.open(resolveCompassUrl(link.url), "_blank");
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not open the print view.", "error");
		}
	};

	return (
		<>
			{!isAnonymous && <CareerCompassTabs active="report" />}
			<div className="mx-auto w-full max-w-[920px] px-5 pt-6 pb-24 md:pb-16">
				<div className="flex flex-wrap items-start justify-between gap-4">
					<div>
						<h1 className="text-[26px] font-bold tracking-tight text-blue-950 md:text-[32px]">Your career report</h1>
						<p className="mt-1 max-w-[660px] text-[15px] leading-[24px] text-[#475569]">{report.headline}</p>
					</div>
					{report.hollandCode && (
						<span className="inline-flex items-center rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
							Interest Code: {report.hollandCode}
						</span>
					)}
				</div>

				{(data.kind === "sample" || report.kind === "sample") && (
					<div className={note}>
						<AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
						<span>
							This is a preview from the 10-minute sample. Take the full exam for a more complete match.
						</span>
					</div>
				)}

				{isAnonymous ? (
					<div className="my-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-[#F3F7FD] p-5">
						<div className="flex items-center gap-3.5">
							<div className="flex size-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
								<Flame className="h-5 w-5" />
							</div>
							<div>
								<p className="font-semibold text-[#0B1020]">Day 1 complete! Start your streak</p>
								<p className="text-xs text-[#5B6275]">
									Sign up free to save your report, track your daily streak, and unlock the full exam.
								</p>
							</div>
						</div>
						<button
							type="button"
							onClick={() => dispatch(openAuthModal({ tab: "signup" }))}
							className={primaryButton}>
							Sign up to save streak
						</button>
					</div>
				) : (
					streak && (
						<div className="my-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-100 bg-[#F5F8FF] p-5">
							<div className="flex items-center gap-3.5">
								<div className="flex size-11 items-center justify-center rounded-xl bg-white text-amber-500 shadow-2xs">
									{streak.current ? <Flame className="h-5 w-5" /> : <Sparkles className="h-5 w-5 text-blue-600" />}
								</div>
								<div>
									<p className="font-semibold text-[#0B1020]">
										{streak.current ? `${streak.current}-day streak` : "Start your daily streak"}
									</p>
									<p className="text-xs text-[#5B6275]">
										Best: {streak.longest} · Total days: {streak.totalDaysDone}
									</p>
									{streak.badges?.length > 0 && (
										<div className="mt-1.5 flex flex-wrap gap-1.5">
											{streak.badges.map((badge: Loose) => (
												<span
													key={badge.id ?? badge.label}
													className="inline-flex items-center gap-1 rounded-md bg-[#FFF3D6] px-2 py-0.5 text-xs font-semibold text-[#7A5200]">
													<Trophy className="h-3 w-3" />
													{badge.label}
												</span>
											))}
										</div>
									)}
								</div>
							</div>
							<Link href="/today" className={primaryButton}>
								View streak &amp; daily plan
								<ArrowRight className="h-4 w-4" />
							</Link>
						</div>
					)
				)}

				<div className="mt-5 flex gap-2 overflow-x-auto py-1">
					{sections.map((key) => (
						<button
							key={key}
							type="button"
							onClick={() => setSection(key)}
							className={`whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-semibold transition ${
								key === activeSection
									? "border-blue-600 bg-blue-600 text-white"
									: "border-[#0B1020]/[0.08] bg-white text-[#5B6275] hover:bg-slate-50 hover:text-[#0B1020]"
							}`}>
							{SECTION_NAMES[key]}
						</button>
					))}
				</div>

				{activeSection === "streams" && report.junior && (
					<div>
						<div className={card}>
							<p className="text-xs font-bold uppercase tracking-wider text-blue-700">
								Recommended Class 11 Stream
							</p>
							<p className="mt-1 text-[22px] font-bold text-[#0B1020]">
								{report.junior.recommendedStreamName || report.junior.recommendedStream}
							</p>
							{report.junior.confidence?.text && (
								<p className="mt-1.5 text-[14px] text-[#475569]">{report.junior.confidence.text}</p>
							)}
							{report.junior.alsoConsider && (
								<p className="mt-2 rounded-lg bg-blue-50 px-3.5 py-2 text-xs font-medium text-blue-900">
									<b>Also consider:</b> {report.junior.alsoConsider}
								</p>
							)}
						</div>

						{(report.junior.streams || []).map((st: Loose) => (
							<div key={st.stream} className={card}>
								<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
									<div>
										<span className="mr-2 rounded-md bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">
											#{st.rank}
										</span>
										<span className="text-[16px] font-semibold text-[#0B1020]">{st.name}</span>
									</div>
									<span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
										{Math.round(st.score)}% fit · {st.label}
									</span>
								</div>
								<ProgressBar pct={st.score} />
								{st.facts && <p className="mt-2.5 text-sm text-[#475569]">{st.facts}</p>}
								{Array.isArray(st.reasons) && st.reasons.length > 0 && (
									<ul className="my-3 list-disc space-y-1 pl-5 text-sm text-[#475569]">
										{st.reasons.slice(0, 3).map((r: string) => (
											<li key={r}>{r}</li>
										))}
									</ul>
								)}
								{Array.isArray(st.watchOuts) && st.watchOuts[0] && (
									<div className={note}>
										<AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
										<span>
											<b>Think about: </b>
											{st.watchOuts[0]}
										</span>
									</div>
								)}
								{Array.isArray(st.careers) && st.careers.length > 0 && (
									<div className="mt-3 flex flex-wrap gap-1.5">
										{st.careers.slice(0, 5).map((c: Loose) => (
											<span
												key={c.id || c.name}
												className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#0B1020]">
												{c.name} ({Math.round(c.fit)}%)
											</span>
										))}
									</div>
								)}
							</div>
						))}

						{Array.isArray(report.junior.subjectCheck) && report.junior.subjectCheck.length > 0 && (
							<div className={card}>
								<p className="mb-3 text-[16px] font-semibold text-[#0B1020]">Subject enjoyment vs aptitude</p>
								<div className="space-y-2.5">
									{report.junior.subjectCheck.map((row: Loose) => (
										<div
											key={row.subject}
											className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-sm last:border-0 last:pb-0">
											<span className="font-semibold text-[#0B1020]">{row.subject}</span>
											<div className="flex items-center gap-3 text-xs text-[#5B6275]">
												{row.enjoy != null && <span>Enjoyment: {row.enjoy}/5</span>}
												{row.skill != null && <span className="font-semibold text-blue-700">Skill: {row.skill}%</span>}
											</div>
											{row.note && <p className="w-full text-xs text-[#5B6275]">{row.note}</p>}
										</div>
									))}
								</div>
							</div>
						)}

						{report.junior.forParents && (
							<div className={card}>
								<p className="text-[16px] font-semibold text-[#0B1020]">Note for parents &amp; guardians</p>
								<p className="mt-1.5 text-sm leading-relaxed text-[#475569]">{report.junior.forParents}</p>
							</div>
						)}
					</div>
				)}

				{activeSection === "careers" && report.junior && (
					<div>
						{(report.junior.careers || []).map((c: Loose, idx: number) => (
							<div key={c.id || c.name} className={card}>
								<div className="flex items-start gap-3.5">
									<span className="flex size-8 flex-none items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
										{idx + 1}
									</span>
									<div className="flex-1">
										<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
											<p className="text-[16px] font-semibold text-[#0B1020]">{c.name}</p>
											<span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
												{Math.round(c.fit)}% fit · {c.label}
											</span>
										</div>
										<ProgressBar pct={c.fit} />
										{c.summary && <p className="mt-2.5 text-sm text-[#475569]">{c.summary}</p>}
										{c.combos && (
											<p className="mt-1.5 text-xs text-[#5B6275]">
												<b>Class 11 subjects:</b> {c.combos}
											</p>
										)}
										{c.after12 && (
											<p className="mt-1 text-xs text-[#5B6275]">
												<b>After Class 12:</b> {c.after12}
											</p>
										)}
										{Array.isArray(c.leadsTo) && c.leadsTo.length > 0 && (
											<div className="mt-2.5 flex flex-wrap gap-1.5">
												{c.leadsTo.map((ref: Loose) => (
													<span
														key={ref.stream}
														className="rounded-full bg-[#E8F1FD] px-2.5 py-0.5 text-xs font-semibold text-[#1464D0]">
														{ref.name}
													</span>
												))}
											</div>
										)}
									</div>
								</div>
							</div>
						))}
					</div>
				)}

				{activeSection === "programs" && !isJunior && (
					<div>
						{report.topPrograms.map((program: Loose, i: number) => (
							<div key={program.programId} className={card}>
								<div className="flex items-start gap-3.5">
									<span className="flex size-8 flex-none items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
										{i + 1}
									</span>
									<div className="flex-1">
										<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
											<p className="text-[16px] font-semibold text-[#0B1020]">{program.name}</p>
											<span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
												{Math.round(program.fit)}% fit
											</span>
										</div>
										<ProgressBar pct={program.fit} />
										<ul className="my-3 list-disc space-y-1 pl-5 text-sm text-[#475569]">
											{program.reasons.slice(0, 3).map((reason: string) => (
												<li key={reason}>{reason}</li>
											))}
										</ul>
										{program.watchOuts?.[0] && (
											<div className={note}>
												<AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
												<span>
													<b>Think about: </b>
													{program.watchOuts[0]}
												</span>
											</div>
										)}
										<Link
											href={`/program/${program.programId}`}
											className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">
											Explore this program
											<ArrowRight className="h-3.5 w-3.5" />
										</Link>
									</div>
								</div>
							</div>
						))}
						<h2 className="mt-8 text-[20px] font-semibold text-[#0B1020]">By category</h2>
						<div className={card}>
							{report.categories.map((category: Loose) => (
								<div
									key={category.name}
									className="flex justify-between border-b border-[#0B1020]/[0.08] py-2 last:border-0">
									<span className="text-[#0B1020]">{category.name}</span>
									<span className="font-bold text-[#1776F0]">{Math.round(category.best)}%</span>
								</div>
							))}
						</div>
					</div>
				)}

				{activeSection === "you" && (
					<div>
						<div className={card}>
							<div className="flex items-center justify-between">
								<p className="text-[16px] font-semibold text-[#0B1020]">Your interest type</p>
								<span className="rounded-full bg-[#E8F1FD] px-3 py-0.5 text-[13px] font-semibold text-[#1464D0]">
									{report.hollandCode}
								</span>
							</div>
							<InterestRadar items={report.interests} />
							{report.interests.slice(0, 3).map((interest: Loose) => (
								<p key={interest.name} className="mb-2 text-[15px] text-[#0B1020]">
									<b>{interest.name}: </b>
									{interest.description}
								</p>
							))}
						</div>
						<div className={card}>
							<p className="text-[16px] font-semibold text-[#0B1020]">Your strengths</p>
							{report.strengths.map((strength: Loose) => (
								<div key={strength.label} className="my-3">
									<div className="mb-1 flex justify-between">
										<b className="text-[#0B1020]">{strength.label}</b>
										<span>{Math.round(strength.score)}</span>
									</div>
									<ProgressBar pct={strength.score} />
									<small className="text-[#5B6275]">{strength.line}</small>
								</div>
							))}
						</div>
						<div className={card}>
							<p className="text-[16px] font-semibold text-[#0B1020]">What matters to you</p>
							<div className="mt-2 flex flex-wrap gap-1.5">
								{report.values.map((value: Loose) => (
									<span
										key={value.label}
										className="rounded-full bg-[#E8F1FD] px-3 py-0.5 text-[13px] font-semibold text-[#1464D0]">
										{value.label}
									</span>
								))}
							</div>
						</div>
						{report.quality.confidence !== "high" && (
							<p className={note}>
								<b>Result confidence: {report.quality.confidence}. </b>
								{report.quality.note ||
									"Some answers looked rushed or inconsistent, so treat this as a starting point."}
							</p>
						)}
					</div>
				)}

				{activeSection === "medical" && !isJunior && report.medical && (
					<div>
						<div className={card}>
							<p className="text-[16px] font-semibold text-[#0B1020]">MBBS reality check</p>
							<p className="mt-1 mb-3 text-[15px] text-[#0B1020]">{report.medical.message}</p>
							<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
								{report.medical.lights.map((light: Loose) => (
									<div key={light.label} className="rounded-[8px] border border-[#0B1020]/[0.08] p-3 text-[14px]">
										<span
											className="mr-1.5 inline-block size-3 rounded-full align-middle"
											style={{ background: LIGHT[light.status] }}
										/>
										<b>{light.label}</b>
										<p className="text-[13px] text-[#5B6275]">{light.detail}</p>
									</div>
								))}
							</div>
							{(report.medical.notes || []).map((text: string) => (
								<p key={text} className={note}>
									{text}
								</p>
							))}
						</div>
						<div className={card}>
							<p className="text-[16px] font-semibold text-[#0B1020]">Medical and health programs compared</p>
							{report.medicalCompare.map((program: Loose) => (
								<div key={program.programId} className="my-3">
									<div className="mb-1 flex justify-between">
										<Link href={`/program/${program.programId}`} className="font-medium text-[#1776F0]">
											{program.name}
										</Link>
										<span className="font-bold text-[#1776F0]">{Math.round(program.fit)}%</span>
									</div>
									<ProgressBar pct={program.fit} />
								</div>
							))}
						</div>
					</div>
				)}

				{activeSection === "improve" && (
					<div>
						{report.plan.gaps.length ? (
							report.plan.gaps.map((gap: Loose) => (
								<div key={gap.courseId} className={card}>
									<p className="text-[16px] font-semibold text-[#0B1020]">{gap.courseTitle}</p>
									<p className="mt-1 text-[15px] text-[#5B6275]">
										{Math.round(gap.score)} now, {Math.round(gap.required)} needed for your top programs
									</p>
									<p className="mt-2 mb-3 text-[15px] text-[#0B1020]">
										<b>Recommended: {gap.recommendedWeeks}-week plan. </b>
										{gap.reason || ""}
									</p>
									<Link href={`/course/${gap.courseId}?weeks=${gap.recommendedWeeks}`} className={primaryButton}>
										Start this plan
									</Link>
								</div>
							))
						) : (
							<div className={card}>
								<p className="text-[15px] text-[#0B1020]">
									No big gaps for your top programs. Keep your habit going with the 7-day starter streak.
								</p>
							</div>
						)}
						<div className={card}>
							<p className="text-[16px] font-semibold text-[#0B1020]">{report.plan.starter.title}</p>
							<p className="mt-1 mb-3 text-[15px] text-[#0B1020]">{report.plan.starter.tagline}</p>
							<Link href="/course/starter" className={outlineButton}>
								Start the 7-day streak
							</Link>
						</div>
						<div className={card}>
							<p className="text-[16px] font-semibold text-[#0B1020]">Why 1, 2, 4 or 6 weeks?</p>
							<p className="mt-1 mb-2 text-[15px] text-[#5B6275]">{report.plan.why.principle}</p>
							{report.plan.why.rules.map((rule: Loose) => (
								<p key={rule.plan} className="mb-2 text-[15px] text-[#0B1020]">
									<b>{rule.plan}: </b>
									{rule.reason}
								</p>
							))}
						</div>
						<div className={card}>
							<p className="text-[16px] font-semibold text-[#0B1020]">Talk to a counsellor</p>
							<p className="mt-1 mb-3 text-[15px] text-[#0B1020]">
								{isJunior
									? "Want help choosing your Class 11 stream? An Edvia counsellor can walk through this report with you and your parents."
									: "Want help choosing a program or applying? An Edvia counsellor can go through this report with you."}
							</p>
							<button type="button" onClick={() => setShowCallRequest(true)} className={primaryButton}>
								Request a call
							</button>
						</div>
					</div>
				)}

				<button type="button" onClick={openPrintView} className={`${outlineButton} no-print mt-2`}>
					<Printer className="h-4 w-4" />
					Print or save PDF
				</button>
				<p className="mt-4 text-[13px] text-[#5B6275]">{report.disclaimer}</p>
			</div>

			{showCallRequest && <CounsellorCallModal onClose={() => setShowCallRequest(false)} />}
		</>
	);
};

const TOPICS = [
	["program_choice", "Choosing a program"],
	["admissions", "Admissions help"],
	["abroad", "Studying abroad"],
	["scholarships", "Scholarships"],
];

const CounsellorCallModal = ({ onClose }: { onClose: () => void }) => {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const [phone, setPhone] = useState("");
	const [topic, setTopic] = useState("program_choice");
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		try {
			const result = await dispatch(requestCounsellorCall({ phone: phone || undefined, topic })).unwrap();
			showToast(result.message, "success");
			onClose();
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not send the request.", "error");
		} finally {
			setLoading(false);
		}
	};

	const inputClass =
		"w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]";

	return (
		<SlideUpModal onClose={onClose}>
			<form onSubmit={handleSubmit}>
				<p className="text-[20px] font-semibold text-[#0B1020]">Talk to a counsellor</p>
				<select className={`${inputClass} mt-4`} value={topic} onChange={(e) => setTopic(e.target.value)}>
					{TOPICS.map(([value, label]) => (
						<option key={value} value={value}>
							{label}
						</option>
					))}
				</select>
				<input
					className={`${inputClass} mt-2`}
					type="tel"
					placeholder="Mobile number"
					value={phone}
					onChange={(e) => setPhone(e.target.value)}
				/>
				<button type="submit" disabled={loading} className={`${primaryButton} mt-4 w-full py-[11px]`}>
					{loading ? "Sending..." : "Request call"}
				</button>
				<button type="button" onClick={onClose} className="mt-3 w-full py-2 text-[15px] font-medium text-[#0B1020]">
					Cancel
				</button>
			</form>
		</SlideUpModal>
	);
};

export default ReportView;
