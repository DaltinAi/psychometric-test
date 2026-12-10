"use client";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { WhiteSpinner } from "../common/Icons";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSeparator,
	InputOTPSlot,
} from "../ui/input-otp";

const PhoneOtp = ({
	setOtp,
	otp,
	phoneNumber,
	submitHandler,
	resendOtpHandler,
	resendLoading,
	resendCountdown,
	getResendButtonText,
	error,
	isPending,
}: {
	isPending: boolean;
	error: string | null;
	submitHandler: (e: React.FormEvent<HTMLFormElement>) => void;
	setOtp: (value: string) => void;
	setShowOtp: (value: boolean) => void;
	otp: string;
	resendOtpHandler?: () => void;
	resendLoading?: boolean;
	resendCountdown?: number;
	getResendButtonText?: () => string;
	phoneNumber: string;
}) => {
	return (
		<form
			onSubmit={(e) => submitHandler(e)}
			className="flex h-full w-full flex-col items-center justify-center gap-4">
			<h2 className="text-center text-xl font-bold leading-tight text-[#0B1020] sm:text-2xl md:text-[32px]">
				Check your messages
			</h2>
			<p className="text-center text-xs text-[#5B6275] ff_jakarta sm:text-sm md:text-base">
				We have sent a 6-digit OTP to your number ending in{" "}
				{phoneNumber.replace(/\d(?=\d{4})/g, "x")}.
			</p>
			<p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#5B6275] ff_jakarta sm:text-[14px]">
				Enter 6-digit OTP
			</p>
			<InputOTP
				required
				pattern={REGEXP_ONLY_DIGITS}
				maxLength={6}
				value={otp}
				onChange={(val) => setOtp(val)}>
				<InputOTPGroup className="gap-1.5 sm:gap-2">
					<InputOTPSlot
						index={0}
						className="h-[48px] w-[40px] rounded-[4px] border-[1.5px] border-[#1464D0] bg-[#1464D00F] text-[20px] font-bold text-[#0B1020] ff_jakarta sm:h-[54px] sm:w-[46px] lg:h-[54px] lg:w-[46px] xl:h-[54px] xl:w-[46px] xl:text-[20px] 2xl:h-[54px] 2xl:w-[46px] 2xl:text-[20px]"
					/>
					<InputOTPSlot
						index={1}
						className="h-[48px] w-[40px] rounded-[4px] border-[1.5px] border-[#1464D0] bg-[#1464D00F] text-[20px] font-bold text-[#0B1020] ff_jakarta sm:h-[54px] sm:w-[46px] lg:h-[54px] lg:w-[46px] xl:h-[54px] xl:w-[46px] xl:text-[20px] 2xl:h-[54px] 2xl:w-[46px] 2xl:text-[20px]"
					/>
					<InputOTPSlot
						index={2}
						className="h-[48px] w-[40px] rounded-[4px] border-[1.5px] border-[#1464D0] bg-[#1464D00F] text-[20px] font-bold text-[#0B1020] ff_jakarta sm:h-[54px] sm:w-[46px] lg:h-[54px] lg:w-[46px] xl:h-[54px] xl:w-[46px] xl:text-[20px] 2xl:h-[54px] 2xl:w-[46px] 2xl:text-[20px]"
					/>
				</InputOTPGroup>
				<InputOTPSeparator className="px-0.5 text-[#5B6275]" />
				<InputOTPGroup className="gap-1.5 sm:gap-2">
					<InputOTPSlot
						index={3}
						className="h-[48px] w-[40px] rounded-[4px] border-[1.5px] border-[#1464D0] bg-[#1464D00F] text-[20px] font-bold text-[#0B1020] ff_jakarta sm:h-[54px] sm:w-[46px] lg:h-[54px] lg:w-[46px] xl:h-[54px] xl:w-[46px] xl:text-[20px] 2xl:h-[54px] 2xl:w-[46px] 2xl:text-[20px]"
					/>
					<InputOTPSlot
						index={4}
						className="h-[48px] w-[40px] rounded-[4px] border-[1.5px] border-[#1464D0] bg-[#1464D00F] text-[20px] font-bold text-[#0B1020] ff_jakarta sm:h-[54px] sm:w-[46px] lg:h-[54px] lg:w-[46px] xl:h-[54px] xl:w-[46px] xl:text-[20px] 2xl:h-[54px] 2xl:w-[46px] 2xl:text-[20px]"
					/>
					<InputOTPSlot
						index={5}
						className="h-[48px] w-[40px] rounded-[4px] border-[1.5px] border-[#1464D0] bg-[#1464D00F] text-[20px] font-bold text-[#0B1020] ff_jakarta sm:h-[54px] sm:w-[46px] lg:h-[54px] lg:w-[46px] xl:h-[54px] xl:w-[46px] xl:text-[20px] 2xl:h-[54px] 2xl:w-[46px] 2xl:text-[20px]"
					/>
				</InputOTPGroup>
			</InputOTP>
			<span className="inline-block text-xs font-medium capitalize text-[#CD2C2C] ff_jakarta empty:hidden sm:text-sm">
				{error}
			</span>

			<div className="order-last flex justify-center">
				<button
					type="button"
					onClick={resendOtpHandler}
					disabled={(resendCountdown && resendCountdown > 0) || resendLoading}
					className={`ff_jakarta text-xs font-medium underline transition-colors ${
						resendCountdown === 0 && !resendLoading
							? "text-[#1464D0] cursor-pointer hover:text-[#0B1020]"
							: "text-[#5B6275] no-underline cursor-not-allowed"
					}`}>
					{getResendButtonText && getResendButtonText()}
				</button>
			</div>

			<button
				type="submit"
				disabled={isPending || otp.length < 6}
				className={`w-full rounded-[4px] py-[14px] text-center text-base font-semibold text-white ff_jakarta transition-all duration-300 sm:py-4 sm:text-lg xl:text-xl ${isPending || otp.length < 6 ? "cursor-not-allowed bg-[#9DB8E8]" : "cursor-pointer bg-[#1776F0] hover:bg-[#1464D0]"}`}>
				{isPending ? <WhiteSpinner /> : "Verify now"}
			</button>
		</form>
	);
};

export default PhoneOtp;
