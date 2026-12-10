"use client";

import Link from "next/link";
import { useState } from "react";

type Group = "All" | "Analysts" | "Diplomats" | "Sentinels" | "Explorers";

type Archetype = {
	code: string;
	name: string;
	group: Exclude<Group, "All">;
	tagline: string;
	traits: string[];
};

const ARCHETYPES: Archetype[] = [
	{ code: "INTJ", name: "Architect", group: "Analysts", tagline: "Strategic, independent thinkers who love solving complex systems.", traits: ["Strategy", "Research", "Engineering"] },
	{ code: "INTP", name: "Logician", group: "Analysts", tagline: "Curious inventors driven by patterns, logic, and original ideas.", traits: ["Analysis", "Computer Science", "Physics"] },
	{ code: "ENTJ", name: "Commander", group: "Analysts", tagline: "Decisive leaders who turn ambitious plans into structured action.", traits: ["Leadership", "Management", "Finance"] },
	{ code: "ENTP", name: "Debater", group: "Analysts", tagline: "Quick-witted explorers who challenge assumptions and spark innovation.", traits: ["Entrepreneurship", "Law", "Product"] },
	{ code: "INFJ", name: "Advocate", group: "Diplomats", tagline: "Insightful idealists guided by empathy, meaning, and long-term vision.", traits: ["Psychology", "Policy", "Writing"] },
	{ code: "INFP", name: "Mediator", group: "Diplomats", tagline: "Creative, value-driven people who seek authenticity and purpose.", traits: ["Design", "Literature", "Counselling"] },
	{ code: "ENFJ", name: "Protagonist", group: "Diplomats", tagline: "Warm communicators who inspire teams and bring out the best in others.", traits: ["Education", "HR", "Public Relations"] },
	{ code: "ENFP", name: "Campaigner", group: "Diplomats", tagline: "Enthusiastic connectors full of imagination and people energy.", traits: ["Media", "Marketing", "Social Impact"] },
	{ code: "ISTJ", name: "Logistician", group: "Sentinels", tagline: "Reliable, detail-focused planners who value accuracy and consistency.", traits: ["Accounting", "Operations", "Medicine"] },
	{ code: "ISFJ", name: "Defender", group: "Sentinels", tagline: "Dedicated, observant supporters who care deeply about practical help.", traits: ["Healthcare", "Nursing", "Administration"] },
	{ code: "ESTJ", name: "Executive", group: "Sentinels", tagline: "Organized coordinators who keep people, timelines, and standards on track.", traits: ["Business", "Supply Chain", "Civil Services"] },
	{ code: "ESFJ", name: "Consul", group: "Sentinels", tagline: "Supportive organizers who build harmony and strong communities.", traits: ["Hospitality", "Teaching", "Client Success"] },
	{ code: "ISTP", name: "Virtuoso", group: "Explorers", tagline: "Hands-on problem solvers who like testing how things work in practice.", traits: ["Mechanical", "Robotics", "Aviation"] },
	{ code: "ISFP", name: "Adventurer", group: "Explorers", tagline: "Sensitive, adaptable creators who express ideas through craft and experience.", traits: ["Architecture", "Fine Arts", "UX Design"] },
	{ code: "ESTP", name: "Entrepreneur", group: "Explorers", tagline: "Action-oriented realists who thrive in fast-moving environments.", traits: ["Sales", "Sports", "Venture"] },
	{ code: "ESFP", name: "Entertainer", group: "Explorers", tagline: "Energetic, spontaneous performers who bring ideas to life with people.", traits: ["Events", "Performing Arts", "Tourism"] },
];

const GROUPS: Group[] = ["All", "Analysts", "Diplomats", "Sentinels", "Explorers"];

const GROUP_BADGE: Record<Exclude<Group, "All">, string> = {
	Analysts: "bg-purple-50 text-purple-700",
	Diplomats: "bg-emerald-50 text-emerald-700",
	Sentinels: "bg-blue-50 text-blue-700",
	Explorers: "bg-amber-50 text-amber-700",
};

export default function ArchetypesPage() {
	const [group, setGroup] = useState<Group>("All");
	const visible = group === "All" ? ARCHETYPES : ARCHETYPES.filter((a) => a.group === group);

	return (
		<div className="mx-auto w-full max-w-[1100px] px-5 py-12">
			<div className="max-w-[680px]">
				<p className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
					16 Personality Archetypes
				</p>
				<h1 className="mt-3 text-[32px] font-bold leading-tight text-[#0B1020] md:text-[40px]">
					Explore the 16 Archetypes
				</h1>
				<p className="mt-2 text-[16px] leading-[26px] text-[#5B6275]">
					Understand how different personality styles approach learning, teamwork, and career choices.
				</p>
			</div>

			<div className="mt-6 flex flex-wrap gap-2">
				{GROUPS.map((g) => (
					<button
						key={g}
						type="button"
						onClick={() => setGroup(g)}
						className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
							group === g
								? "border-blue-600 bg-blue-600 text-white"
								: "border-[#0B1020]/10 bg-white text-[#5B6275] hover:text-[#0B1020]"
						}`}>
						{g}
					</button>
				))}
			</div>

			<div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				{visible.map((item) => (
					<div key={item.code} className="flex flex-col rounded-[10px] border border-[#0B1020]/[0.08] bg-white p-5">
						<div className="flex items-center justify-between gap-2">
							<span className="text-lg font-bold text-blue-700">{item.code}</span>
							<span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${GROUP_BADGE[item.group]}`}>
								{item.group}
							</span>
						</div>
						<p className="mt-1 text-[17px] font-semibold text-[#0B1020]">{item.name}</p>
						<p className="mt-2 flex-1 text-[14px] leading-[22px] text-[#5B6275]">{item.tagline}</p>
						<div className="mt-4 flex flex-wrap gap-1.5">
							{item.traits.map((trait) => (
								<span
									key={trait}
									className="rounded-md bg-[#F3F7FD] px-2 py-0.5 text-xs font-medium text-[#1464D0]">
									{trait}
								</span>
							))}
						</div>
					</div>
				))}
			</div>

			<div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-blue-100 bg-[#F3F7FD] p-6">
				<div>
					<p className="text-lg font-semibold text-[#0B1020]">Not sure which type fits you?</p>
					<p className="mt-1 text-sm text-[#5B6275]">
						Take the Career Compass assessment to see your strengths, interests, and best-fit programs.
					</p>
				</div>
				<Link
					href="/"
					className="inline-flex h-10 items-center justify-center rounded-md bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700">
					Take the assessment
				</Link>
			</div>
		</div>
	);
}
