"use client";
import Link from "next/link";

const TABS = [
	{ key: "home", icon: "🏠", label: "Home" },
	{ key: "today", icon: "🔥", label: "Today" },
	{ key: "report", icon: "🧭", label: "Report" },
	{ key: "learn", icon: "📚", label: "Improve" },
	{ key: "programs", icon: "🎓", label: "Programs" },
] as const;

export type CareerCompassTab = (typeof TABS)[number]["key"];

// Student app tabs: a strip under the navbar on desktop, a fixed bottom bar on mobile.
const CareerCompassTabs = ({ active }: { active?: CareerCompassTab }) => (
	<>
		<nav className="no-print hidden border-b border-[#0B1020]/[0.08] bg-white md:block">
			<div className="mx-auto flex max-w-[1100px] gap-1 px-5">
				{TABS.map((tab) => (
					<Link
						key={tab.key}
						href={`/${tab.key}`}
						className={`flex items-center gap-2 border-b-2 px-4 py-3 text-[15px] font-medium transition ${
							tab.key === active
								? "border-[#1776F0] text-[#1776F0]"
								: "border-transparent text-[#5B6275] hover:text-[#0B1020]"
						}`}>
						<span aria-hidden>{tab.icon}</span>
						{tab.label}
					</Link>
				))}
			</div>
		</nav>
		<nav className="no-print fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-[#0B1020]/[0.08] bg-white pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] md:hidden">
			{TABS.map((tab) => (
				<Link
					key={tab.key}
					href={`/${tab.key}`}
					className={`flex-1 p-1 text-center text-[12px] font-semibold ${tab.key === active ? "text-[#1776F0]" : "text-[#5B6275]"}`}>
					<span className="block text-[20px]" aria-hidden>
						{tab.icon}
					</span>
					{tab.label}
				</Link>
			))}
		</nav>
	</>
);

export default CareerCompassTabs;
