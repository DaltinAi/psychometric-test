"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import Loading from "@/components/common/Loading";
import CareerCompassTabs from "@/components/career-compass/CareerCompassTabs";
import Stimulus from "@/components/career-compass/Stimulus";
import useToastNotification from "@/hook/useToastNotification";
import { completeDay, getDayTask } from "@/store/feature/career-compass/learn/learnApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Loose } from "@/store/types/careerCompassTypes";

const card = "my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5";
const primaryButton =
	"flex w-full items-center justify-center rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50";
const optionClass = (selected: boolean) =>
	`rounded-[8px] border-2 bg-white text-[15px] text-[#0B1020] transition ${
		selected ? "border-[#1776F0] bg-[#E8F1FD] font-semibold" : "border-[#0B1020]/[0.08] hover:border-[#1776F0]/40"
	}`;

const OneToFive = ({ value, onPick }: { value?: number; onPick: (v: number) => void }) => (
	<div className="mt-3 grid grid-cols-5 gap-1.5">
		{[1, 2, 3, 4, 5].map((v) => (
			<button
				key={v}
				type="button"
				onClick={() => onPick(v)}
				className={`${optionClass(value === v)} py-3 text-center text-[20px] font-bold`}>
				{v}
			</button>
		))}
	</div>
);

// One day of an improvement plan: tip, practice questions and a short reflection.
export default function CareerCompassDay({ params }: { params: Promise<{ enrollmentId: string; day: string }> }) {
	const { enrollmentId, day } = use(params);
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const { dayTask, dayResult, error } = useAppSelector((state) => state.careerCompassLearn);
	useErrorToast(error);
	const [answers, setAnswers] = useState<Record<string, number>>({});
	const [reflection, setReflection] = useState("");
	const [rating, setRating] = useState<number>();
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		dispatch(getDayTask({ enrollmentId, day }));
	}, [enrollmentId, day, dispatch]);

	const handleFinish = async () => {
		setLoading(true);
		try {
			await dispatch(
				completeDay({
					enrollmentId,
					day,
					answers,
					reflection: reflection || undefined,
					habitRating: rating || undefined,
				}),
			).unwrap();
			window.scrollTo(0, 0);
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not save today.", "error");
		} finally {
			setLoading(false);
		}
	};

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!dayTask) return <Loading />;

	if (dayResult) {
		const result = dayResult.result;
		return (
			<>
				<CareerCompassTabs active="today" />
				<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-24 md:pb-16">
					<div className={`${card} text-center`}>
						<div className="text-[40px]">🔥</div>
						<p className="text-[34px] font-bold text-[#1776F0]">{dayResult.streak.current}</p>
						<p className="mb-2 text-[#0B1020]">day streak</p>
						<p className="text-[15px] text-[#0B1020]">
							{result.score != null
								? `You got ${result.correct} of ${result.total} (${result.score}%).`
								: "Nicely done."}
						</p>
						{dayResult.courseFinished && (
							<p className="mt-3 rounded-[8px] bg-[#E6F6ED] px-4 py-3 text-[14px] text-[#145C35]">
								You finished the whole plan! 🎉
							</p>
						)}
					</div>
					{result.details
						?.filter((detail: Loose) => detail.explain)
						.map((detail: Loose, i: number) => (
							<div key={i} className={card}>
								<b className="text-[#0B1020]">
									{detail.correct === false || (detail.points != null && detail.points < 3) ? "Review: " : "Correct: "}
								</b>
								<span className="text-[#0B1020]">{detail.explain}</span>
							</div>
						))}
					<Link href="/today" className={primaryButton}>
						Back to today
					</Link>
					<Link
						href="/home"
						className="mt-2 flex w-full items-center justify-center rounded-[4px] border border-[#868FA2] bg-white px-5 py-[10px] text-[14px] font-medium text-[#0B1020] hover:bg-[#F7F9FD]">
						Home
					</Link>
				</div>
			</>
		);
	}

	const task = dayTask.task;
	const showReflection = task.type === "reflect" || task.kind === "habit" || task.kind === "starter";

	return (
		<>
			<CareerCompassTabs active="today" />
			<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-24 md:pb-16">
				<Link href="/today" className="text-[14px] font-medium text-[#1776F0] hover:underline">
					← Back
				</Link>
				<div className="mt-3">
					<span className="rounded-full bg-[#E8F1FD] px-3 py-0.5 text-[13px] font-semibold text-[#1464D0]">
						Day {task.day} of {task.totalDays} · Week {task.week}
					</span>
				</div>
				<h1 className="mt-3 text-[28px] font-bold text-[#0B1020]">{task.title}</h1>
				{task.theme && (
					<p className="mt-1 text-[15px] text-[#5B6275]">
						{task.theme}: {task.goal}
					</p>
				)}
				{task.tip && (
					<div className={card}>
						<p className="text-[16px] font-semibold text-[#0B1020]">{task.tip.title}</p>
						<p className="mt-1 text-[15px] text-[#0B1020]">{task.tip.body}</p>
					</div>
				)}
				{task.body && (
					<div className={card}>
						<p className="text-[15px] text-[#0B1020]">{task.body}</p>
					</div>
				)}
				{task.habit && (
					<div className={card}>
						<p className="text-[16px] font-semibold text-[#0B1020]">Your habit this week</p>
						<p className="mt-1 text-[15px] text-[#0B1020]">
							{typeof task.habit === "string" ? task.habit : `${task.habit.title || ""} ${task.habit.body || ""}`}
						</p>
					</div>
				)}
				{task.challenge && (
					<div className={card}>
						<p className="text-[16px] font-semibold text-[#0B1020]">Challenge</p>
						<p className="mt-1 text-[15px] text-[#0B1020]">
							{typeof task.challenge === "string" ? task.challenge : task.challenge.join(" ")}
						</p>
					</div>
				)}

				{dayTask.items.map((item: Loose, n: number) => (
					<div key={item.id} className={card}>
						<p className="mb-2 text-[17px] font-semibold text-[#0B1020]">
							{n + 1}. {item.text}
						</p>
						<Stimulus s={item.stimulus} />
						{item.type === "likert" ? (
							<OneToFive value={answers[item.id]} onPick={(v) => setAnswers({ ...answers, [item.id]: v })} />
						) : (
							item.options.map((option: string, i: number) => (
								<button
									key={i}
									type="button"
									onClick={() => setAnswers({ ...answers, [item.id]: i })}
									className={`${optionClass(answers[item.id] === i)} my-2 block w-full p-3.5 text-left`}>
									{option}
								</button>
							))
						)}
					</div>
				))}

				{showReflection && (
					<div className={card}>
						<p className="text-[16px] font-semibold text-[#0B1020]">Reflect</p>
						<textarea
							rows={3}
							maxLength={600}
							value={reflection}
							onChange={(e) => setReflection(e.target.value)}
							placeholder={task.reflectPrompt || "Write one line about today."}
							className="mt-2 w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]"
						/>
						<p className="mt-3 text-[15px] text-[#5B6275]">How well did you keep your habit? (1 to 5)</p>
						<OneToFive value={rating} onPick={setRating} />
					</div>
				)}

				<button type="button" disabled={dayTask.completed || loading} onClick={handleFinish} className={primaryButton}>
					{dayTask.completed ? "Already done" : loading ? "Saving..." : "Finish today"}
				</button>
			</div>
		</>
	);
}
