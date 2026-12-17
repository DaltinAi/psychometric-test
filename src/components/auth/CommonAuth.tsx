"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import SlideUpModal from "@/components/common/SlideUpModal";
import useToastNotification from "@/hook/useToastNotification";
import {
	consumePostAuthRedirect,
	forgotPassword,
	getAuthErrorMessage,
	loginWithEmail,
	registerWithEmail,
	sendPhoneOtp,
	verifyPhoneOtp,
} from "@/utils/edviaAuthClient";

type AuthMode = "modal" | "page" | "sheet" | "inline";
type AuthMethod = "phone" | "email";
type EmailTab = "login" | "signup" | "forgot";

export interface CommonAuthProps {
	onClose?: () => void;
	setShow?: (show: boolean) => void;
	initialTab?: "login" | "signup";
	mode?: AuthMode;
}

const inputClass =
	"w-full rounded-[6px] border border-[#0B1020]/[0.15] bg-white px-3.5 py-2.5 text-[15px] text-[#0B1020] outline-none transition focus:border-[#1776F0]";
const labelClass = "mb-1 block text-[13px] font-semibold text-[#0B1020]";
const primaryBtn =
	"mt-4 flex w-full items-center justify-center rounded-[6px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity hover:opacity-90 disabled:opacity-50";

// Unified sign-in / sign-up wired directly to edvia-auth-service (Phone+OTP and Email/Password).
export default function CommonAuth({ onClose, setShow, initialTab = "login", mode = "modal" }: CommonAuthProps) {
	const router = useRouter();
	const { showToast } = useToastNotification();

	const [method, setMethod] = useState<AuthMethod>("phone");
	const [emailTab, setEmailTab] = useState<EmailTab>(initialTab);
	const [loading, setLoading] = useState(false);
	const [errorMsg, setErrorMsg] = useState<string | null>(null);
	const [infoMsg, setInfoMsg] = useState<string | null>(null);

	// Phone OTP state
	const [phone, setPhone] = useState("");
	const [otpSent, setOtpSent] = useState(false);
	const [otpIsNewUser, setOtpIsNewUser] = useState(false);
	const [otp, setOtp] = useState("");
	const [otpFirstName, setOtpFirstName] = useState("");
	const [otpLastName, setOtpLastName] = useState("");

	// Email state
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [firstName, setFirstName] = useState("");
	const [lastName, setLastName] = useState("");
	const [phoneOptional, setPhoneOptional] = useState("");

	const finishAuth = () => {
		setErrorMsg(null);
		const redirect = consumePostAuthRedirect();
		onClose?.();
		setShow?.(false);
		if (redirect) {
			router.push(redirect);
		}
	};

	const resetNotices = () => {
		setErrorMsg(null);
		setInfoMsg(null);
	};

	const handleSendOtp = async (e: React.FormEvent) => {
		e.preventDefault();
		resetNotices();
		setLoading(true);
		try {
			const res = await sendPhoneOtp(phone);
			setOtpSent(true);
			setOtpIsNewUser(!res.user_id);
			setInfoMsg(res.message || "OTP sent to your phone number.");
		} catch (err) {
			setErrorMsg(getAuthErrorMessage(err, "Could not send OTP."));
		} finally {
			setLoading(false);
		}
	};

	const handleVerifyOtp = async (e: React.FormEvent) => {
		e.preventDefault();
		resetNotices();
		setLoading(true);
		try {
			await verifyPhoneOtp({
				phone_number: phone,
				otp,
				first_name: otpIsNewUser ? otpFirstName : undefined,
				last_name: otpIsNewUser ? otpLastName : undefined,
			});
			showToast("Signed in successfully.", "success");
			finishAuth();
		} catch (err) {
			setErrorMsg(getAuthErrorMessage(err, "Invalid or expired OTP."));
		} finally {
			setLoading(false);
		}
	};

	const handleEmailSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		resetNotices();
		setLoading(true);
		try {
			if (emailTab === "login") {
				await loginWithEmail(email, password);
				showToast("Signed in successfully.", "success");
				finishAuth();
			} else if (emailTab === "signup") {
				await registerWithEmail({
					email,
					password,
					first_name: firstName,
					last_name: lastName,
					phone_number: phoneOptional || undefined,
				});
				showToast("Account created successfully.", "success");
				finishAuth();
			} else {
				const res = await forgotPassword(email);
				setInfoMsg(res.message || "If the email exists, a password reset link has been sent.");
			}
		} catch (err) {
			setErrorMsg(getAuthErrorMessage(err, "Please check your details and try again."));
		} finally {
			setLoading(false);
		}
	};

	const content = (
		<div className="w-full">
			<div className="mb-4 text-center">
				<h2 className="text-[22px] font-bold text-[#0B1020]">
					{method === "phone"
						? "Sign in with mobile OTP"
						: emailTab === "signup"
							? "Create your Edvia account"
							: emailTab === "forgot"
								? "Reset your password"
								: "Log in with email"}
				</h2>
				<p className="mt-1 text-[14px] text-[#5B6275]">
					{method === "phone"
						? "Students can sign in quickly with a 6-digit OTP."
						: "Use your Edvia email for students, schools, or counsellors."}
				</p>
			</div>

			<div className="mb-5 grid grid-cols-2 rounded-[8px] bg-[#F0F4FB] p-1">
				<button
					type="button"
					onClick={() => {
						resetNotices();
						setMethod("phone");
					}}
					className={`rounded-[6px] py-2 text-[13px] font-semibold transition ${
						method === "phone" ? "bg-white text-[#1464D0] shadow-sm" : "text-[#5B6275] hover:text-[#0B1020]"
					}`}>
					Mobile OTP
				</button>
				<button
					type="button"
					onClick={() => {
						resetNotices();
						setMethod("email");
					}}
					className={`rounded-[6px] py-2 text-[13px] font-semibold transition ${
						method === "email" ? "bg-white text-[#1464D0] shadow-sm" : "text-[#5B6275] hover:text-[#0B1020]"
					}`}>
					Email &amp; password
				</button>
			</div>

			{errorMsg && (
				<p className="mb-3 rounded-[6px] bg-[#FDECEC] px-3.5 py-2.5 text-[13px] text-[#A4262C]">{errorMsg}</p>
			)}
			{infoMsg && (
				<p className="mb-3 rounded-[6px] bg-[#E6F6ED] px-3.5 py-2.5 text-[13px] text-[#145C35]">{infoMsg}</p>
			)}

			{method === "phone" ? (
				!otpSent ? (
					<form onSubmit={handleSendOtp} className="space-y-3">
						<div>
							<label className={labelClass}>Mobile number (10 digits)</label>
							<input
								className={inputClass}
								type="tel"
								placeholder="e.g. 9876543210"
								value={phone}
								onChange={(e) => setPhone(e.target.value)}
								required
								autoComplete="tel"
							/>
						</div>
						<button type="submit" disabled={loading} className={primaryBtn}>
							{loading ? "Sending OTP..." : "Send OTP"}
						</button>
					</form>
				) : (
					<form onSubmit={handleVerifyOtp} className="space-y-3">
						<div>
							<label className={labelClass}>6-digit OTP sent to {phone}</label>
							<input
								className={inputClass}
								type="text"
								inputMode="numeric"
								pattern="[0-9]{6}"
								maxLength={6}
								placeholder="123456"
								value={otp}
								onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
								required
								autoComplete="one-time-code"
							/>
						</div>
						{otpIsNewUser && (
							<div className="grid grid-cols-2 gap-3">
								<div>
									<label className={labelClass}>First name</label>
									<input
										className={inputClass}
										value={otpFirstName}
										onChange={(e) => setOtpFirstName(e.target.value)}
										required
									/>
								</div>
								<div>
									<label className={labelClass}>Last name</label>
									<input
										className={inputClass}
										value={otpLastName}
										onChange={(e) => setOtpLastName(e.target.value)}
									/>
								</div>
							</div>
						)}
						<button type="submit" disabled={loading || otp.length !== 6} className={primaryBtn}>
							{loading ? "Verifying..." : "Verify & continue"}
						</button>
						<button
							type="button"
							onClick={() => {
								setOtpSent(false);
								setOtp("");
								resetNotices();
							}}
							className="w-full py-1.5 text-[13px] font-medium text-[#1776F0] hover:underline">
							Change phone number
						</button>
					</form>
				)
			) : (
				<form onSubmit={handleEmailSubmit} className="space-y-3">
					{emailTab === "signup" && (
						<div className="grid grid-cols-2 gap-3">
							<div>
								<label className={labelClass}>First name</label>
								<input
									className={inputClass}
									value={firstName}
									onChange={(e) => setFirstName(e.target.value)}
									required
								/>
							</div>
							<div>
								<label className={labelClass}>Last name</label>
								<input
									className={inputClass}
									value={lastName}
									onChange={(e) => setLastName(e.target.value)}
									required
								/>
							</div>
						</div>
					)}
					<div>
						<label className={labelClass}>Email address</label>
						<input
							className={inputClass}
							type="email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							required
							autoComplete="email"
						/>
					</div>
					{emailTab !== "forgot" && (
						<div>
							<label className={labelClass}>Password</label>
							<input
								className={inputClass}
								type="password"
								minLength={emailTab === "signup" ? 8 : undefined}
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								required
								autoComplete={emailTab === "signup" ? "new-password" : "current-password"}
							/>
						</div>
					)}
					{emailTab === "signup" && (
						<div>
							<label className={labelClass}>Mobile number (optional)</label>
							<input
								className={inputClass}
								type="tel"
								value={phoneOptional}
								onChange={(e) => setPhoneOptional(e.target.value)}
								autoComplete="tel"
							/>
						</div>
					)}
					<button type="submit" disabled={loading} className={primaryBtn}>
						{loading
							? "Please wait..."
							: emailTab === "signup"
								? "Create account"
								: emailTab === "forgot"
									? "Send reset link"
									: "Log in"}
					</button>
					<div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px]">
						{emailTab === "login" ? (
							<>
								<button
									type="button"
									onClick={() => {
										resetNotices();
										setEmailTab("forgot");
									}}
									className="text-[#5B6275] hover:text-[#1776F0] hover:underline">
									Forgot password?
								</button>
								<button
									type="button"
									onClick={() => {
										resetNotices();
										setEmailTab("signup");
									}}
									className="font-semibold text-[#1776F0] hover:underline">
									Create an account
								</button>
							</>
						) : (
							<button
								type="button"
								onClick={() => {
									resetNotices();
									setEmailTab("login");
								}}
								className="font-semibold text-[#1776F0] hover:underline">
								Back to log in
							</button>
						)}
					</div>
				</form>
			)}
		</div>
	);

	if (mode === "page" || mode === "inline") {
		return <div className="mt-4 w-full">{content}</div>;
	}

	return (
		<SlideUpModal
			zIndexClass="z-[100]"
			maxWidthClass="max-w-[440px]"
			onClose={() => {
				onClose?.();
				setShow?.(false);
			}}>
			<button
				type="button"
				aria-label="Close"
				onClick={() => {
					onClose?.();
					setShow?.(false);
				}}
				className="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-md text-[#5B6275] hover:bg-slate-100 hover:text-[#0B1020]">
				<X className="size-4" />
			</button>
			{content}
		</SlideUpModal>
	);
}
