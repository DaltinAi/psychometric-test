"use client";
import Link from "next/link";
import { useEffect } from "react";
import Loading from "@/components/common/Loading";
import CareerCompassTabs from "@/components/career-compass/CareerCompassTabs";
import { getCourses, getEnrollments, getRecommendations } from "@/store/feature/career-compass/learn/learnApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Loose } from "@/store/types/careerCompassTypes";

const card = "my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5";
const primaryButton =
	"mt-3 inline-flex items-center justify-center gap-2 rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-4 py-[9px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90";

export default function CareerCompassLearn() {
	const dispatch = useAppDispatch();
	const { recommendations, courses, enrollments, error } = useAppSelector((state) => state.careerCompassLearn);
	useErrorToast(error);

	useEffect(() => {
		dispatch(getRecommendations());
		dispatch(getCourses());
		dispatch(getEnrollments());
	}, [dispatch]);

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!recommendations || !courses || !enrollments) return <Loading />;

	const active = enrollments.filter((enrollment: Loose) => enrollment.status === "active");

	return (
		<>
			<CareerCompassTabs active="learn" />
			<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-24 md:pb-16">
				<h1 className="text-[28px] font-bold text-[#0B1020] md:text-[34px]">Improve your skills</h1>
				<p className="mt-1 text-[15px] text-[#5B6275]">Short daily plans: 5 to 10 minutes a day, 7 days a week.</p>

				{active.length > 0 && (
					<>
						<h2 className="mt-8 text-[20px] font-semibold text-[#0B1020]">In progress</h2>
						{active.map((enrollment: Loose) => (
							<div key={enrollment.id} className={card}>
								<div className="mb-2 flex items-center justify-between gap-3">
									<p className="font-semibold text-[#0B1020]">{enrollment.title}</p>
									<span className="rounded-full bg-[#E8F1FD] px-3 py-0.5 text-[13px] font-semibold text-[#1464D0]">
										Day {enrollment.currentDay} of {enrollment.totalDays}
									</span>
								</div>
								<div className="h-2 overflow-hidden rounded-full bg-[#E8EEF7]">
									<div
										className="h-full rounded-full bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)]"
										style={{ width: `${Math.max(2, enrollment.progressPct)}%` }}
									/>
								</div>
								<Link href="/today" className={primaryButton}>
									Continue
								</Link>
							</div>
						))}
					</>
				)}

				{recommendations.length > 0 && (
					<>
						<h2 className="mt-8 text-[20px] font-semibold text-[#0B1020]">Recommended for you</h2>
						{recommendations.map((gap: Loose) => (
							<div key={gap.courseId} className={card}>
								<p className="font-semibold text-[#0B1020]">{gap.courseTitle}</p>
								<p className="mt-1 text-[15px] text-[#5B6275]">{gap.reason || ""}</p>
								<Link href={`/course/${gap.courseId}?weeks=${gap.recommendedWeeks}`} className={primaryButton}>
									Start {gap.recommendedWeeks}-week plan
								</Link>
							</div>
						))}
					</>
				)}

				<div className={card}>
					<p className="font-semibold text-[#0B1020]">7-Day Starter Streak</p>
					<p className="mt-1 text-[15px] text-[#5B6275]">Not sure where to begin? Build the daily habit first.</p>
					<Link
						href="/course/starter"
						className="mt-3 inline-flex items-center justify-center rounded-[4px] border border-[#868FA2] bg-white px-4 py-[8px] text-[14px] font-medium text-[#0B1020] hover:bg-[#F7F9FD]">
						Start
					</Link>
				</div>

				<h2 className="mt-8 text-[20px] font-semibold text-[#0B1020]">All courses</h2>
				{courses.map((course: Loose) => (
					<Link
						key={course.id}
						href={`/course/${course.id}`}
						className={`${card} block transition hover:border-[#1776F0]/40`}>
						<p className="text-[16px] font-semibold text-[#0B1020]">{course.title}</p>
						<p className="mt-1 text-[13px] text-[#5B6275]">{course.tagline}</p>
					</Link>
				))}
			</div>
		</>
	);
}
