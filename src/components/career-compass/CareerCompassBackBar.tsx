"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

// The navbar links go to edvia.ai, so every Career Compass page gets its own way back.
const CareerCompassBackBar = () => {
	const router = useRouter();
	const pathname = usePathname();

	if (pathname === "/" || pathname?.startsWith("/exam")) return null;

	const goBack = () => {
		// Opened directly (no history in this tab): go to the Career Compass home instead of leaving the site.
		if (window.history.length > 1) router.back();
		else router.push("/");
	};

	return (
		<div className="no-print flex items-center justify-between border-b border-[#0B1020]/[0.08] bg-white px-5 py-2.5">
			<button
				type="button"
				onClick={goBack}
				className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0B1020] transition hover:text-[#1776F0]">
				<span aria-hidden>←</span>
				Back
			</button>
			<Link href="/" className="text-[14px] font-semibold text-[#1776F0] hover:underline">
				Career Compass
			</Link>
		</div>
	);
};

export default CareerCompassBackBar;
