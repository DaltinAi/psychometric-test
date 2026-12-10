"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import Loading from "@/components/common/Loading";
import CareerCompassTabs from "@/components/career-compass/CareerCompassTabs";
import { useQuery } from "@/hook/useQuery";
import useToastNotification from "@/hook/useToastNotification";
import { enrollCourse, getCourse, getRecommendations } from "@/store/feature/career-compass/learn/learnApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Loose } from "@/store/types/careerCompassTypes";

const primaryButton =
	"mt-4 flex w-full items-center justify-center rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50";

export default function CareerCompassCourse({ params }: { params: Promise<{ id: string }> }) {
	const { id } = use(params);
	const router = useRouter();
	const dispatch = useAppDispatch();
	const query = useQuery();
	const { showToast } = useToastNotification();
	const { course, recommendations, error } = useAppSelector((state) => state.careerCompassLearn);
	useErrorToast(error);
	const [weeks, setWeeks] = useState<number | null>(null);
	const [loading, setLoading] = useState(false);
	const isStarter = id === "starter";

	useEffect(() => {
		if (isStarter) return;
		dispatch(getCourse(id));
		dispatch(getRecommendations());
	}, [id, isStarter, dispatch]);

	const ready = !isStarter && course?.course.id === id && !!recommendations && !!query;
	const suggested = ready
		? Number(query?.weeks) || recommendations!.find((gap: Loose) => gap.courseId === id)?.recommendedWeeks || 2
		: null;

	useEffect(() => {
		if (suggested != null && weeks == null) setWeeks(suggested);
	}, [suggested, weeks]);

	const enroll = async () => {
		setLoading(true);
		try {
			await dispatch(
				enrollCourse(isStarter ? { courseId: "starter" } : { courseId: id, weeks: weeks ?? undefined }),
			).unwrap();
			router.push("/today");
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not start this plan.", "error");
			setLoading(false);
		}
	};

	if (isStarter)
		return (
			<>
				<CareerCompassTabs active="learn" />
				<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-24 md:pb-16">
					<Link href="/learn" className="text-[14px] font-medium text-[#1776F0] hover:underline">
						← Back
					</Link>
					<div className="mt-3 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-7">
						<h1 className="text-[28px] font-bold text-[#0B1020]">7-Day Starter Streak</h1>
						<p className="mt-2 text-[15px] leading-[24px] text-[#0B1020]">
							Seven days, five minutes a day: one tip, one practice and one reflection each day. Finish all seven to
							earn your first badge.
						</p>
						<button type="button" disabled={loading} onClick={enroll} className={primaryButton}>
							{loading ? "Starting..." : "Start the 7-day streak"}
						</button>
					</div>
				</div>
			</>
		);

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!ready || !course || weeks == null) return <Loading />;

	const { course: details, durations } = course;

	return (
		<>
			<CareerCompassTabs active="learn" />
			<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-24 md:pb-16">
				<Link href="/learn" className="text-[14px] font-medium text-[#1776F0] hover:underline">
					← Back
				</Link>
				<h1 className="mt-3 text-[28px] font-bold text-[#0B1020] md:text-[34px]">{details.title}</h1>
				<p className="mt-2 text-[15px] leading-[24px] text-[#5B6275]">{details.why}</p>

				<div className="my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5">
					<p className="text-[16px] font-semibold text-[#0B1020]">What you will work on</p>
					{details.weeks.map(([title, goal]: [string, string], i: number) => (
						<p key={i} className="my-1.5 text-[15px] text-[#0B1020]">
							<b>
								Week {i + 1}: {title}.{" "}
							</b>
							{goal}
						</p>
					))}
				</div>

				<h2 className="mt-8 text-[20px] font-semibold text-[#0B1020]">Choose your plan</h2>
				{durations.map((duration: Loose) => (
					<button
						key={duration.weeks}
						type="button"
						onClick={() => setWeeks(duration.weeks)}
						className={`my-2 block w-full rounded-[8px] border-2 bg-white p-3.5 text-left transition ${
							duration.weeks === weeks
								? "border-[#1776F0] bg-[#E8F1FD]"
								: "border-[#0B1020]/[0.08] hover:border-[#1776F0]/40"
						}`}>
						<span className="block text-[15px] font-semibold text-[#0B1020]">
							{duration.label}
							{duration.weeks === suggested ? "  ★ suggested" : ""}
						</span>
						<span className="block text-[13px] text-[#5B6275]">{duration.use}</span>
					</button>
				))}
				<button type="button" disabled={loading} onClick={enroll} className={primaryButton}>
					{loading ? "Starting..." : `Start ${weeks}-week plan`}
				</button>
			</div>
		</>
	);
}
