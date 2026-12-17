"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";

interface SlideUpModalProps {
	onClose: () => void;
	children: ReactNode;
	maxWidthClass?: string;
	zIndexClass?: string;
}

/**
 * Mobile-responsive modal that slides up smoothly from the bottom on open.
 */
export default function SlideUpModal({
	onClose,
	children,
	maxWidthClass = "max-w-[480px]",
	zIndexClass = "z-[80]",
}: SlideUpModalProps) {
	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ duration: 0.2 }}
			onClick={onClose}
			className={`fixed inset-0 ${zIndexClass} flex items-end justify-center bg-[#0B1020]/50 p-0 backdrop-blur-[2px] md:items-center md:p-4`}>
			<motion.div
				initial={{ y: "100%", opacity: 0.6 }}
				animate={{ y: 0, opacity: 1 }}
				transition={{ type: "spring", stiffness: 360, damping: 32, mass: 0.9 }}
				onClick={(e) => e.stopPropagation()}
				className={`relative max-h-[90dvh] w-full ${maxWidthClass} overflow-y-auto rounded-t-[16px] bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:p-6 md:rounded-[12px]`}>
				{children}
			</motion.div>
		</motion.div>
	);
}
