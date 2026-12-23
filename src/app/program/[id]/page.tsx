"use client";
import Link from "next/link";
import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import Loading from "@/components/common/Loading";
import CareerCompassTabs from "@/components/career-compass/CareerCompassTabs";
import { useAuth } from "@/hook/useAuth";
import { getMyProgramMatch, getProgram } from "@/store/feature/career-compass/programs/programsApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const card = "my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5";
const cardTitle = "mb-2 text-[16px] font-semibold text-[#0B1020]";

const BulletList = ({ items }: { items: string[] }) => (
	<ul className="list-disc space-y-1 pl-5 text-[15px] text-[#5B6275]">
		{items.map((item) => (
			<li key={item}>{item}</li>
		))}
	</ul>
);
const TextOrList = ({ value }: { value: string | string[] }) =>
	Array.isArray(value) ? <BulletList items={value} /> : <p className="text-[15px] text-[#5B6275]">{value}</p>;

export default function CareerCompassProgram({ params }: { params: Promise<{ id: string }> }) {
	const { id } = use(params);
	const dispatch = useAppDispatch();
	const router = useRouter();
	const { isAnonymous } = useAuth();
	const me = useAppSelector((state) => state.careerCompassProfile.me);
	const hasProfile = !!me;
	const isClass10 = !isAnonymous && (me?.student?.classLevel === 10 || me?.student?.stream === "G10");
	const { program, myMatch, error } = useAppSelector((state) => state.careerCompassPrograms);
	useErrorToast(error);

	useEffect(() => {
		if (isClass10) {
			router.replace("/home");
			return;
		}
		dispatch(getProgram(id));
	}, [id, isClass10, dispatch, router]);

	useEffect(() => {
		if (hasProfile && !isClass10) dispatch(getMyProgramMatch(id));
	}, [id, hasProfile, isClass10, dispatch]);

	if (isClass10) return <Loading />;

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!program || program.id !== id) return <Loading />;

	return (
		<>
			<CareerCompassTabs active="programs" />
			<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-24 md:pb-16">
				<Link href="/programs" className="no-print text-[14px] font-medium text-[#1776F0] hover:underline">
					← All programs
				</Link>
				<h1 className="mt-3 text-[28px] font-bold text-[#0B1020] md:text-[34px]">{program.name}</h1>
				<p className="mt-1 text-[15px] text-[#5B6275]">
					{program.category} · {program.duration}
				</p>

				{myMatch?.match && (
					<div className={card}>
						<div className="mb-2 flex justify-between">
							<b className="text-[#0B1020]">Your fit</b>
							<span className="font-bold text-[#1776F0]">{Math.round(myMatch.match.fit)}%</span>
						</div>
						<div className="h-2 overflow-hidden rounded-full bg-[#E8EEF7]">
							<div
								className="h-full rounded-full bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)]"
								style={{ width: `${Math.max(2, Math.min(100, myMatch.match.fit))}%` }}
							/>
						</div>
						{myMatch.match.reasons.slice(0, 3).map((reason: string) => (
							<p key={reason} className="mt-2 text-[15px] text-[#0B1020]">
								• {reason}
							</p>
						))}
						{myMatch.match.watchOuts?.map((text: string) => (
							<p key={text} className="mt-3 rounded-[8px] bg-[#FFF7E6] px-4 py-3 text-[14px] text-[#6B4700]">
								{text}
							</p>
						))}
					</div>
				)}

				<p className="my-4 text-[16px] leading-[26px] text-[#0B1020]">{program.overview}</p>
				<div className={card}>
					<p className={cardTitle}>What you will study</p>
					<TextOrList value={program.studies} />
				</div>
				<div className={card}>
					<p className={cardTitle}>A day in the life</p>
					<TextOrList value={program.dayInLife} />
				</div>
				<div className={card}>
					<p className={cardTitle}>Careers</p>
					<BulletList items={program.careers} />
				</div>
				<div className={card}>
					<p className={cardTitle}>Entrance exams</p>
					<BulletList items={program.exams} />
				</div>
				<div className="grid gap-x-4 sm:grid-cols-2">
					<div className={card}>
						<p className={cardTitle}>Good things</p>
						<BulletList items={program.pros} />
					</div>
					<div className={card}>
						<p className={cardTitle}>Hard things</p>
						<BulletList items={program.cons} />
					</div>
				</div>
				<div className={card}>
					<p className={cardTitle}>Think before you choose</p>
					<TextOrList value={program.think} />
				</div>
				{program.related?.length > 0 && (
					<div className={card}>
						<p className={cardTitle}>Related programs</p>
						<div className="flex flex-wrap gap-1.5">
							{program.related.map((related: { id: string; name: string }) => (
								<Link
									key={related.id}
									href={`/program/${related.id}`}
									className="rounded-full bg-[#E8F1FD] px-3 py-0.5 text-[13px] font-semibold text-[#1464D0] hover:bg-[#D6E6FC]">
									{related.name}
								</Link>
							))}
						</div>
					</div>
				)}
			</div>
		</>
	);
}
