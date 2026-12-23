"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { logout } from "@/utils/edviaAuthClient";
import { useAuth } from "@/hook/useAuth";
import { openAuthModal } from "@/store/feature/common/commonSlice";
import { useAppDispatch } from "@/store/hooks";
import UserAvatar from "./UserAvatar";
import NotificationBell from "./NotificationBell";

const SCHOOL_APP_URL = (
	process.env.NEXT_PUBLIC_SCHOOL_APP_URL ||
	(process.env.NODE_ENV === "development" ? "http://localhost:3001" : "")
).replace(/\/$/, "");

const NAV_ITEMS = [
	{ label: "Home", href: "/" },
	...(SCHOOL_APP_URL ? [{ label: "For Schools", href: SCHOOL_APP_URL, external: true }] : []),
] as const;

const navLinkClass = (active: boolean) =>
	`relative inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm transition-colors hover:bg-slate-100 ${active
		? "font-semibold text-blue-700 after:absolute after:inset-x-2 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-blue-600"
		: "font-medium text-[#0B1020]"
	}`;

const CommonNavbar = ({ spacer = false }: { spacer?: boolean }) => {
	const { isAnonymous, userDetails } = useAuth();
	const pathname = usePathname();
	const router = useRouter();
	const dispatch = useAppDispatch();
	const [mobileOpen, setMobileOpen] = useState(false);

	useEffect(() => {
		document.body.classList.toggle("!overflow-hidden", mobileOpen);
		return () => document.body.classList.remove("!overflow-hidden");
	}, [mobileOpen]);

	const closeMobile = () => setMobileOpen(false);

	const handleLogout = async () => {
		closeMobile();
		try {
			await logout();
		} finally {
			router.replace("/");
		}
	};

	const accountName = userDetails?.firstName
		? userDetails.firstName
		: userDetails?.phone || "User";
	const dashboardHref = "/home";

	const isActive = (href: string) => {
		if (href === "/") return pathname === "/";
		return pathname?.startsWith(href) ?? false;
	};

	return (
		<>
			<header
				role="banner"
				data-spacer={spacer ? "sticky" : undefined}
				className="sticky top-0 z-50 w-full border-b border-[#0B102014] bg-white/80 backdrop-blur-lg">
				<div className="mx-auto flex h-16 w-full items-center justify-between px-5 sm:px-8 lg:w-[86vw] lg:max-w-[1680px] lg:px-[28px]">
					<Link
						href="/"
						onClick={closeMobile}
						className="flex shrink-0 items-center gap-2">
						<Image
							src="/logo/png/sideLogoDark.png"
							alt="Edvia"
							width={624}
							height={180}
							priority
							className="h-9 w-auto rounded-md"
						/>
					</Link>

					<nav aria-label="Main" className="hidden items-center gap-1 md:flex">
						{NAV_ITEMS.map((item) =>
							"external" in item && item.external ? (
								<a key={item.label} href={item.href} className={navLinkClass(false)}>
									{item.label}
								</a>
							) : (
								<Link
									key={item.label}
									href={item.href}
									className={navLinkClass(isActive(item.href))}>
									{item.label}
								</Link>
							),
						)}

						{!isAnonymous && (
							<Link
								href={dashboardHref}
								className={navLinkClass(isActive(dashboardHref))}>
								Dashboard
							</Link>
						)}

						{isAnonymous ? (
							<div className="ml-2 flex items-center gap-2">
								<button
									type="button"
									onClick={() => dispatch(openAuthModal({ tab: "login" }))}
									className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium text-[#0B1020] transition-colors hover:bg-slate-100">
									Log in
								</button>
								<button
									type="button"
									onClick={() => dispatch(openAuthModal({ tab: "signup" }))}
									className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow transition-colors hover:bg-blue-700">
									Sign up
								</button>
							</div>
						) : (
							<div className="ml-2 flex items-center gap-2">
								<NotificationBell />
								<Link
									href={dashboardHref}
									className="flex items-center gap-2 rounded-full border border-[#0B1020]/10 bg-[#F0F4FB] py-1 pl-1.5 pr-3 text-sm font-medium text-[#0B1020] transition-colors hover:border-blue-300">
									<span className="flex size-7 items-center justify-center rounded-full bg-white text-[#1776F0]">
										<UserAvatar className="size-4" />
									</span>
									<span>{accountName}</span>
								</Link>
								<button
									type="button"
									aria-label="Log out"
									title="Log out"
									onClick={handleLogout}
									className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#5B6275] transition-colors hover:bg-slate-100 hover:text-[#0B1020]">
									<LogOut className="h-4 w-4" />
								</button>
							</div>
						)}
					</nav>

					{!isAnonymous && <div className="ml-auto mr-1 md:hidden"><NotificationBell /></div>}
					<button
						type="button"
						aria-label={mobileOpen ? "Close menu" : "Open menu"}
						aria-expanded={mobileOpen}
						onClick={() => setMobileOpen((prev) => !prev)}
						className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#0B1020] transition-colors hover:bg-slate-100 md:hidden">
						{mobileOpen ? (
							<X className="h-5 w-5" />
						) : (
							<Menu className="h-5 w-5" />
						)}
					</button>
				</div>

				{mobileOpen && (
					<div className="border-t border-[#0B102014] bg-white px-5 py-4 md:hidden">
						<nav aria-label="Mobile" className="flex flex-col gap-1">
							{NAV_ITEMS.map((item) =>
								"external" in item && item.external ? (
									<a
										key={item.label}
										href={item.href}
										onClick={closeMobile}
										className="rounded-md px-3 py-2.5 text-sm font-medium text-[#0B1020] transition-colors hover:bg-slate-100">
										{item.label}
									</a>
								) : (
									<Link
										key={item.label}
										href={item.href}
										onClick={closeMobile}
										className={`rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-slate-100 ${isActive(item.href)
											? "bg-blue-50 font-semibold text-blue-700"
											: "font-medium text-[#0B1020]"
											}`}>
										{item.label}
									</Link>
								),
							)}

							{!isAnonymous && (
								<Link
									href={dashboardHref}
									onClick={closeMobile}
									className={`rounded-md px-3 py-2.5 text-sm transition-colors hover:bg-slate-100 ${isActive(dashboardHref)
										? "bg-blue-50 font-semibold text-blue-700"
										: "font-medium text-[#0B1020]"
										}`}>
									Dashboard
								</Link>
							)}
						</nav>

						<div className="mt-4 border-t border-[#0B102014] pt-4">
							{isAnonymous ? (
								<div className="flex flex-col gap-2">
									<button
										type="button"
										onClick={() => {
											closeMobile();
											dispatch(openAuthModal({ tab: "login" }));
										}}
										className="inline-flex h-10 w-full items-center justify-center rounded-md border border-[#0B1020]/15 bg-white px-4 text-sm font-medium text-[#0B1020] transition-colors hover:bg-slate-50">
										Log in
									</button>
									<button
										type="button"
										onClick={() => {
											closeMobile();
											dispatch(openAuthModal({ tab: "signup" }));
										}}
										className="inline-flex h-10 w-full items-center justify-center rounded-md bg-blue-600 px-4 text-sm font-medium text-white shadow transition-colors hover:bg-blue-700">
										Sign up
									</button>
								</div>
							) : (
								<div className="flex items-center justify-between gap-3">
									<div className="flex items-center gap-2.5">
										<div className="flex size-9 items-center justify-center rounded-full border border-[#0B1020]/10 bg-[#F0F4FB] text-[#1776F0]">
											<UserAvatar className="size-4" />
										</div>
										<div className="flex flex-col leading-tight">
											<span className="text-[10px] font-semibold uppercase tracking-wide text-[#8C93AA]">
												Signed in
											</span>
											<span className="text-sm font-medium text-[#0B1020]">
												{accountName}
											</span>
										</div>
									</div>
									<button
										type="button"
										onClick={handleLogout}
										className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#0B1020]/15 px-3 text-sm font-medium text-[#0B1020] transition-colors hover:bg-slate-50">
										<LogOut className="h-4 w-4" />
										Log out
									</button>
								</div>
							)}
						</div>
					</div>
				)}
			</header>
		</>
	);
};

export default CommonNavbar;
