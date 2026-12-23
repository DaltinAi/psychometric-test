"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileBarChart2, Flame, GraduationCap, Home } from "lucide-react";
import { useAuth } from "@/hook/useAuth";
import { useAppSelector } from "@/store/hooks";

const ALL_NAV_ITEMS = [
	{ key: "home", href: "/home", icon: Home, label: "Home" },
	{ key: "today", href: "/today", icon: Flame, label: "Today" },
	{ key: "report", href: "/report", icon: FileBarChart2, label: "Report" },
	{ key: "learn", href: "/learn", icon: BookOpen, label: "Improve" },
	{ key: "programs", href: "/programs", icon: GraduationCap, label: "Programs" },
] as const;

const STUDENT_PREFIXES = ["/home", "/today", "/report", "/learn", "/programs", "/course", "/day", "/program"];

function getActiveKey(pathname: string): string | null {
	if (pathname.startsWith("/home")) return "home";
	if (pathname.startsWith("/today") || pathname.startsWith("/day")) return "today";
	if (pathname.startsWith("/report")) return "report";
	if (pathname.startsWith("/learn") || pathname.startsWith("/course")) return "learn";
	if (pathname.startsWith("/programs") || pathname.startsWith("/program")) return "programs";
	return null;
}

export default function CareerCompassShell({ children }: { children: ReactNode }) {
	const pathname = usePathname() || "";
	const { isAnonymous } = useAuth();
	const student = useAppSelector((state) => state.careerCompassProfile.me?.student);
	const isClass10 = student?.classLevel === 10 || student?.stream === "G10";

	const navItems = isClass10 ? ALL_NAV_ITEMS.filter((item) => item.key !== "programs") : ALL_NAV_ITEMS;

	const showStudentNav =
		!isAnonymous && STUDENT_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

	if (!showStudentNav) {
		return <>{children}</>;
	}

	const activeKey = getActiveKey(pathname);

	return (
		<div className="flex min-h-[65vh] flex-col md:flex-row">
			{/* ─── Desktop Left Sidebar ─────────────────────────────────────────── */}
			<aside className="no-print hidden w-[220px] shrink-0 border-r border-[#0B1020]/[0.08] bg-[#FAFCFF] px-3 py-6 md:block">
				<div className="sticky top-24">
					<p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#8C93AA]">
						Student Menu
					</p>
					<nav aria-label="Student navigation" className="flex flex-col gap-1">
						{navItems.map((item) => {
							const Icon = item.icon;
							const isActive = item.key === activeKey;
							return (
								<Link
									key={item.key}
									href={item.href}
									className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition ${
										isActive
											? "bg-blue-50 font-semibold text-blue-700"
											: "font-medium text-[#475569] hover:bg-slate-100 hover:text-[#0B1020]"
									}`}>
									<Icon className={`h-4 w-4 ${isActive ? "text-blue-600" : "text-[#64748B]"}`} aria-hidden />
									<span>{item.label}</span>
								</Link>
							);
						})}
					</nav>
				</div>
			</aside>

			{/* ─── Main Content ─────────────────────────────────────────────────── */}
			<div className="min-w-0 flex-1">{children}</div>

			{/* ─── Mobile Floating Bottom Bar ───────────────────────────────────── */}
			<nav
				aria-label="Mobile navigation"
				className="no-print fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex justify-around rounded-2xl border border-[#0B1020]/[0.1] bg-white/95 px-1.5 py-1.5 shadow-[0_12px_32px_-8px_rgba(11,16,32,0.18)] backdrop-blur-md md:hidden">
				{navItems.map((item) => {
					const Icon = item.icon;
					const isActive = item.key === activeKey;
					return (
						<Link
							key={item.key}
							href={item.href}
							className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
								isActive ? "bg-blue-50 text-blue-600" : "text-[#5B6275]"
							}`}>
							<Icon className="h-5 w-5" aria-hidden />
							<span>{item.label}</span>
						</Link>
					);
				})}
			</nav>
		</div>
	);
}
