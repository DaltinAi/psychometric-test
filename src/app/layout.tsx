import { BASE_URL } from "@/utils/Constants";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import { Toaster } from "sonner";

const plusJakartaSans = Plus_Jakarta_Sans({
	subsets: ["latin"],
	weight: ["200", "300", "400", "500", "600", "700", "800"],
	display: "swap",
	variable: "--font-plus-jakarta",
});

import CommonNavbar from "@/components/common/CommonNavbar";
import CommonFooter from "@/components/common/CommonFooter";
import { PublicFrame } from "@/components/common/PublicFrame";
import CareerCompassShell from "@/components/career-compass/CareerCompassShell";
import GlobalAuthModal from "@/components/auth/GlobalAuthModal";
import CareerCompassSessionSync from "@/components/career-compass/CareerCompassSessionSync";
import HashRedirect from "@/components/career-compass/HashRedirect";
import { AuthStateProvider } from "@/hook/AuthStateProvider";

import "./globals.css";
import AuthProvider from "./providers/AuthProvider";
import { ReduxProvider } from "./providers/redux-provider";

export const viewport: Viewport = {
	themeColor: "#1776f0",
	width: "device-width",
	initialScale: 1,
};

export const metadata: Metadata = {
	metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || BASE_URL),
	title: "Career Compass | Edvia.ai",
	description:
		"A friendly 60-minute career-fit exam for Class 11 and 12. See which programs match your interests, strengths and values, and get a daily plan to improve.",
	icons: {
		icon: "/logo/svg/logomarkColoured.svg",
		apple: "/logo/png/sideLogoDark.png",
	},
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" className={plusJakartaSans.variable}>
			<body
				className={plusJakartaSans.className}
				style={{
					backgroundImage: "url('/assets/images/svg/course-finder-bg.svg')",
					backgroundRepeat: "repeat",
					backgroundPosition: "top center",
				}}>
				<AuthStateProvider>
					<ReduxProvider>
						<CareerCompassSessionSync />
						<HashRedirect />
						<Toaster position="top-right" />
						<NextTopLoader color="#1776f0" showSpinner={false} />
						<CommonNavbar spacer />
						<AuthProvider>
							<PublicFrame>
								<main className="min-h-[60vh]">
									<CareerCompassShell>{children}</CareerCompassShell>
								</main>
								<div className="border-t border-[#0B102014]">
									<CommonFooter />
								</div>
							</PublicFrame>
						</AuthProvider>
						<GlobalAuthModal />
					</ReduxProvider>
				</AuthStateProvider>
			</body>
		</html>
	);
}
