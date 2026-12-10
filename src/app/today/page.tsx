"use client";
import Link from "next/link";
import { useEffect } from "react";
import Loading from "@/components/common/Loading";
import CareerCompassTabs from "@/components/career-compass/CareerCompassTabs";
import { getToday } from "@/store/feature/career-compass/profile/profileApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Loose } from "@/store/types/careerCompassTypes";

const card = "my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5";
const primaryButton =
	"mt-3 flex w-full items-center justify-center rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90";

export default function CareerCompassToday() {
	const dispatch = useAppDispatch();
	const { today, todayLoading, error } = useAppSelector((state) => state.careerCompassProfile);
	useErrorToast(error);

	useEffect(() => {
		dispatch(getToday());
	}, [dispatch]);

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!today || todayLoading) return <Loading />;

	const streak = today.streak;

	return (
		<>
			<CareerCompassTabs active="today" />
			<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-24 md:pb-16">
				<div className={`${card} text-center`}>
					<div className="text-[40px]">{streak.current ? "🔥" : "✨"}</div>
					<p className="text-[34px] font-bold text-[#1776F0]">{streak.current}</p>
					<p className="text-[#0B1020]">day streak</p>
					<p className="text-[13px] text-[#5B6275]">
						Best: {streak.longest} · Total days: {streak.totalDaysDone}
					</p>
					<div className="mt-2">
						{streak.badges.map((badge: Loose) => (
							<span
								key={badge.label}
								className="m-0.5 inline-block rounded-[6px] bg-[#FFF3D6] px-2.5 py-0.5 text-[13px] font-semibold text-[#7A5200]">
								{badge.label}
							</span>
						))}
					</div>
				</div>

				{today.cards.length ? (
					today.cards.map((task: Loose) => (
						<div key={task.enrollmentId} className={card}>
							<div className="flex items-center justify-between gap-3">
								<p className="font-semibold text-[#0B1020]">{task.courseTitle}</p>
								<span className="rounded-full bg-[#E8F1FD] px-3 py-0.5 text-[13px] font-semibold text-[#1464D0]">
									Day {task.day}/{task.totalDays}
								</span>
							</div>
							<p className="mt-1 text-[15px] text-[#5B6275]">
								{task.title}
								{task.theme ? " · " + task.theme : ""} · {task.minutes} min
							</p>
							{task.done ? (
								<p className="mt-3 rounded-[8px] bg-[#E6F6ED] px-4 py-3 text-[14px] text-[#145C35]">Done for today ✓</p>
							) : (
								<Link href={`/day/${task.enrollmentId}/${task.day}`} className={primaryButton}>
									Start today&apos;s 5 minutes
								</Link>
							)}
							{task.missedDays.length > 0 && (
								<p className="mt-3 text-[14px] text-[#5B6275]">
									Catch up:{" "}
									{task.missedDays.map((day: number) => (
										<Link
											key={day}
											href={`/day/${task.enrollmentId}/${day}`}
											className="mr-2 font-semibold text-[#1776F0]">
											Day {day}
										</Link>
									))}
								</p>
							)}
						</div>
					))
				) : (
					<div className={card}>
						<p className="text-[15px] text-[#0B1020]">{today.suggestion}</p>
						<Link href="/learn" className={`${primaryButton} w-auto inline-flex`}>
							Choose a plan
						</Link>
					</div>
				)}
			</div>
		</>
	);
}
