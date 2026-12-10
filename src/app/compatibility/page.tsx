"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

const TYPES = [
	"INTJ", "INTP", "ENTJ", "ENTP",
	"INFJ", "INFP", "ENFJ", "ENFP",
	"ISTJ", "ISFJ", "ESTJ", "ESFJ",
	"ISTP", "ISFP", "ESTP", "ESFP",
] as const;

type TypeCode = (typeof TYPES)[number];

const selectClass =
	"w-full rounded-md border border-[#0B1020]/15 bg-white px-3 py-2.5 text-sm font-medium text-[#0B1020] outline-none focus:border-blue-600";

function computeCompatibility(a: TypeCode, b: TypeCode) {
	const shared = [0, 1, 2, 3].filter((i) => a[i] === b[i]).length;
	const sameCore = a[1] === b[1] && a[2] === b[2];
	const complementaryEnergy = a[0] !== b[0];

	let score = 64 + shared * 6 + (sameCore ? 10 : 0) + (complementaryEnergy ? 6 : 2);
	if (a === b) score = 84;
	score = Math.min(96, Math.max(60, score));

	const dynamics = [
		a[0] === b[0]
			? a[0] === "E"
				? "Both bring high social energy and quick brainstorming."
				: "Both value calm focus, independent thinking, and quiet space."
			: "One brings outward momentum while the other brings reflective depth.",
		a[1] === b[1]
			? a[1] === "N"
				? "You naturally connect over big-picture ideas and future possibilities."
				: "You stay grounded in practical facts, timelines, and real-world steps."
			: "Combining big-picture vision with practical execution makes your plans stronger.",
		a[2] === b[2]
			? a[2] === "T"
				? "Decisions stay objective, direct, and focused on logic."
				: "Decisions prioritize empathy, harmony, and people's feelings."
			: "Balancing objective analysis with human empathy helps avoid blind spots.",
	];

	const tip =
		a[3] === b[3]
			? "You share a similar pace for planning and deadlines."
			: "Agree early on structure vs flexibility so neither feels rushed or boxed in.";

	return { score, dynamics, tip };
}

export default function CompatibilityPage() {
	const [typeA, setTypeA] = useState<TypeCode>("INTJ");
	const [typeB, setTypeB] = useState<TypeCode>("ENFP");

	const result = useMemo(() => computeCompatibility(typeA, typeB), [typeA, typeB]);

	return (
		<div className="mx-auto w-full max-w-[820px] px-5 py-12">
			<p className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
				Type Compatibility
			</p>
			<h1 className="mt-3 text-[32px] font-bold leading-tight text-[#0B1020] md:text-[40px]">
				Compare Two Archetypes
			</h1>
			<p className="mt-2 text-[16px] leading-[26px] text-[#5B6275]">
				See how two personality types collaborate, communicate, and balance each other in study groups or projects.
			</p>

			<div className="mt-8 rounded-[12px] border border-[#0B1020]/[0.08] bg-white p-6">
				<div className="grid gap-4 sm:grid-cols-2">
					<div>
						<label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
							First Type
						</label>
						<select
							value={typeA}
							onChange={(e) => setTypeA(e.target.value as TypeCode)}
							className={selectClass}>
							{TYPES.map((t) => (
								<option key={t} value={t}>
									{t}
								</option>
							))}
						</select>
					</div>
					<div>
						<label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
							Second Type
						</label>
						<select
							value={typeB}
							onChange={(e) => setTypeB(e.target.value as TypeCode)}
							className={selectClass}>
							{TYPES.map((t) => (
								<option key={t} value={t}>
									{t}
								</option>
							))}
						</select>
					</div>
				</div>

				<div className="mt-6 rounded-[10px] bg-[#F3F7FD] p-5">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<p className="text-sm font-medium text-[#5B6275]">
								{typeA} + {typeB} Collaboration Match
							</p>
							<p className="mt-0.5 text-3xl font-bold text-blue-700">{result.score}%</p>
						</div>
						<Link
							href="/archetypes"
							className="text-sm font-semibold text-blue-700 hover:underline">
							Browse all 16 archetypes →
						</Link>
					</div>

					<ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-[#0B1020]">
						{result.dynamics.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>

					<p className="mt-4 rounded-md bg-white px-4 py-3 text-sm text-[#5B6275]">
						<strong className="text-[#0B1020]">Teamwork tip:</strong> {result.tip}
					</p>
				</div>
			</div>
		</div>
	);
}
