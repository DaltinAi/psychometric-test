"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/hook/useAuth";
import { createAttempt, getExamOverview } from "@/store/feature/career-compass/exam/examApi";
import { openAuthModal } from "@/store/feature/common/commonSlice";
import useErrorToast from "@/hook/useErrorToast";
import useToastNotification from "@/hook/useToastNotification";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const STEPS = [
	{ title: "Pick your stream", text: "Take the exam in 2 or 3 short sittings." },
	{ title: "See your fit", text: "Get your interest type, strengths and best-fit programs." },
	{ title: "Honest medical check", text: "Medical students also get an MBBS vs other health programs check." },
	{ title: "Improve daily", text: "Follow a 1 to 6 week plan, just 5 minutes a day, to build weak skills." },
];

export default function CareerCompassLanding() {
	const router = useRouter();
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const { isAnonymous } = useAuth();
	const { overview, error } = useAppSelector((state) => state.careerCompassExam);
	const [startingSample, setStartingSample] = useState(false);
	useErrorToast(error);

	useEffect(() => {
		if (!overview) dispatch(getExamOverview());
	}, [overview, dispatch]);

	// Sample test is open to everyone without signing in; full dashboard requires an account.
	const handleStart = async (sample: boolean) => {
		if (sample) {
			if (!isAnonymous) {
				router.push("/home?sample=1");
				return;
			}
			setStartingSample(true);
			try {
				const attempt = await dispatch(createAttempt({ kind: "sample" })).unwrap();
				router.push(`/exam/${attempt.id}`);
			} catch (err) {
				showToast((err as { message?: string }).message ?? "Could not start the sample test.", "error");
			} finally {
				setStartingSample(false);
			}
			return;
		}
		if (isAnonymous) dispatch(openAuthModal({ tab: "signup" }));
		else router.push("/home");
	};

	return (
		<>
			<section className="bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] text-white">
				<div className="mx-auto grid max-w-[1100px] gap-10 px-5 py-16 md:grid-cols-[1.3fr_1fr] md:py-24">
					<div>
						<p className="mb-4 inline-block rounded-full bg-white/15 px-3 py-1 text-[13px] font-semibold uppercase tracking-[0.08em]">
							Edvia Career Compass
						</p>
						<h1 className="text-[34px] font-bold leading-[1.15] md:text-[48px]">Find the career that fits you</h1>
						<p className="mt-4 max-w-[560px] text-[17px] leading-[28px] text-white/90">
							A friendly 60-minute exam for Class 11 and 12. See which programs match your interests, strengths and
							values, and get a daily plan to improve where you are weak.
						</p>
						<div className="mt-8 flex flex-wrap gap-3">
							<button
								type="button"
								onClick={() => handleStart(false)}
								className="inline-flex items-center justify-center rounded-[4px] bg-white px-5 py-[11px] text-[14px] font-semibold text-[#1776F0] transition hover:bg-white/90">
								{isAnonymous ? "Start free" : "Open my dashboard"}
							</button>
							{isAnonymous && (
								<button
									type="button"
									disabled={startingSample}
									onClick={() => handleStart(true)}
									className="inline-flex items-center justify-center rounded-[4px] border border-white/80 px-5 py-[10px] text-[14px] font-semibold text-white transition hover:bg-white/10 disabled:opacity-60">
									{startingSample ? "Starting sample..." : "Try 10-minute sample"}
								</button>
							)}
						</div>
					</div>
					<div className="hidden items-center md:flex">
						<div className="w-full rounded-[12px] bg-white/10 p-6">
							{["Interest type", "Strengths", "Best-fit programs", "Improvement plan"].map((item, index) => (
								<div key={item} className="flex items-center gap-3 border-b border-white/15 py-3 last:border-0">
									<span className="flex size-8 items-center justify-center rounded-full bg-white text-[14px] font-bold text-[#1776F0]">
										{index + 1}
									</span>
									<span className="text-[16px] font-semibold">{item}</span>
								</div>
							))}
						</div>
					</div>
				</div>
			</section>

			<section className="mx-auto max-w-[1100px] px-5 py-12">
				<h2 className="text-[24px] font-semibold text-[#0B1020]">How it works</h2>
				<div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{STEPS.map((step, index) => (
						<div key={step.title} className="rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5">
							<span className="mb-3 flex size-9 items-center justify-center rounded-full bg-[#E8F1FD] font-bold text-[#1776F0]">
								{index + 1}
							</span>
							<p className="text-[16px] font-semibold text-[#0B1020]">{step.title}</p>
							<p className="mt-1 text-[15px] leading-[24px] text-[#5B6275]">{step.text}</p>
						</div>
					))}
				</div>

				<h2 className="mt-12 text-[24px] font-semibold text-[#0B1020]">Choose your stream</h2>
				{!overview && !error && <p className="mt-4 text-[15px] text-[#5B6275]">Loading streams...</p>}
				{overview && (
					<div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{overview.streams.map((stream) => (
							<div key={stream.id} className="rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5">
								<p className="text-[16px] font-semibold text-[#0B1020]">{stream.name}</p>
								<p className="mt-1 text-[15px] text-[#5B6275]">{stream.subjects}</p>
								<p className="mt-2 text-[13px] font-semibold text-[#1776F0]">
									{overview.forms[stream.id].full.minutes} min full exam
								</p>
							</div>
						))}
					</div>
				)}

				<p className="mt-10 text-[15px] leading-[24px] text-[#5B6275]">
					Career guidance, not a test of intelligence. Your results are private to you unless you and your parent choose
					to share them.
				</p>
			</section>
		</>
	);
}
