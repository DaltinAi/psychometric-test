"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Loading from "@/components/common/Loading";
import CareerCompassTabs from "@/components/career-compass/CareerCompassTabs";
import { useAuth } from "@/hook/useAuth";
import { getPrograms } from "@/store/feature/career-compass/programs/programsApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Loose } from "@/store/types/careerCompassTypes";

export default function CareerCompassPrograms() {
	const dispatch = useAppDispatch();
	const router = useRouter();
	const { isAnonymous, loading: authLoading } = useAuth();
	const { me, meLoading } = useAppSelector((state) => state.careerCompassProfile);
	const { programs, categories, error } = useAppSelector((state) => state.careerCompassPrograms);
	useErrorToast(error);
	const [category, setCategory] = useState("All");
	const [search, setSearch] = useState("");

	const stream = me?.student?.stream;
	const isClass10 = !isAnonymous && (me?.student?.classLevel === 10 || stream === "G10");

	useEffect(() => {
		if (authLoading || meLoading) return;
		if (isClass10) {
			router.replace("/home");
			return;
		}
		dispatch(getPrograms(isAnonymous ? undefined : stream));
	}, [authLoading, meLoading, isAnonymous, isClass10, stream, dispatch, router]);

	if (isClass10) {
		return <Loading />;
	}

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!programs) return <Loading />;

	const visible = programs.filter(
		(program: Loose) =>
			(category === "All" || program.category === category) &&
			(!search || program.name.toLowerCase().includes(search.toLowerCase())),
	);

	return (
		<>
			<CareerCompassTabs active="programs" />
			<div className="mx-auto w-full max-w-[1100px] px-5 pt-8 pb-24 md:pb-16">
				<h1 className="text-[28px] font-bold text-[#0B1020] md:text-[34px]">Explore programs</h1>
				<input
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					placeholder="Search programs or careers"
					className="my-4 w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]"
				/>
				<div className="flex gap-2 overflow-x-auto py-1">
					{["All", ...categories].map((item) => (
						<button
							key={item}
							type="button"
							onClick={() => setCategory(item)}
							className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-[14px] font-semibold transition ${
								item === category
									? "border-[#1776F0] bg-[#1776F0] text-white"
									: "border-[#0B1020]/[0.08] bg-white text-[#5B6275] hover:text-[#0B1020]"
							}`}>
							{item}
						</button>
					))}
				</div>
				<div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{visible.map((program: Loose) => (
						<Link
							key={program.id}
							href={`/program/${program.id}`}
							className="rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5 transition hover:border-[#1776F0]/40">
							<p className="text-[16px] font-semibold text-[#0B1020]">{program.name}</p>
							<p className="mt-1 text-[13px] text-[#5B6275]">
								{program.duration} · {program.exams?.slice(0, 2).join(", ") || ""}
							</p>
						</Link>
					))}
				</div>
			</div>
		</>
	);
}
