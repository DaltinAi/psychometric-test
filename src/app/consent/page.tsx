"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Loading from "@/components/common/Loading";
import RedeemModal from "@/components/career-compass/RedeemModal";
import useToastNotification from "@/hook/useToastNotification";
import {
	getConsentStatus,
	getConsentText,
	sendGuardianRequest,
} from "@/store/feature/career-compass/consent/consentApi";
import { getMe } from "@/store/feature/career-compass/profile/profileApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const inputClass =
	"w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]";
const labelClass = "mb-1.5 mt-4 block text-[14px] font-semibold text-[#0B1020]";
const card = "my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5";

// Under-18 students ask a parent or guardian to approve before the exam.
export default function CareerCompassConsent() {
	const router = useRouter();
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const { text, status, error } = useAppSelector((state) => state.careerCompassConsent);
	useErrorToast(error);
	const [guardianName, setGuardianName] = useState("");
	const [guardianPhone, setGuardianPhone] = useState("");
	const [guardianEmail, setGuardianEmail] = useState("");
	const [sent, setSent] = useState<{
		message: string;
		devLink?: string;
	} | null>(null);
	const [loading, setLoading] = useState(false);
	const [showRedeem, setShowRedeem] = useState(false);

	const refresh = useCallback(() => {
		dispatch(getConsentStatus());
		dispatch(getConsentText());
	}, [dispatch]);

	useEffect(() => {
		refresh();
	}, [refresh]);

	useEffect(() => {
		if (status === "granted" || status === "not_required") {
			dispatch(getMe());
			router.replace("/home");
		}
	}, [status, dispatch, router]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		try {
			const result = await dispatch(
				sendGuardianRequest({
					guardianName,
					guardianPhone: guardianPhone || undefined,
					guardianEmail: guardianEmail || undefined,
				}),
			).unwrap();
			setSent(result);
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not send the link.", "error");
		} finally {
			setLoading(false);
		}
	};

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!text || !status || status === "granted" || status === "not_required") return <Loading />;

	// devLink is an absolute /#/consent/<token> URL; open the guardian page on this site.
	const devPath = sent?.devLink ? "/guardian/" + sent.devLink.split("/consent/")[1] : null;

	return (
		<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-16">
			<div className={card}>
				<h1 className="text-[22px] font-bold text-[#0B1020]">One step before we start</h1>
				<p className="mt-2 text-[15px] leading-[24px] text-[#0B1020]">
					Because you are under 18, we need your parent or guardian to say yes. We will send them a secure link. It
					takes one minute.
				</p>
				<ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] text-[#5B6275]">
					{text.student.points.map((point: string) => (
						<li key={point}>{point}</li>
					))}
				</ul>
			</div>

			{(status === "denied" || status === "revoked") && (
				<p className="my-4 rounded-[8px] bg-[#FFF7E6] px-4 py-3 text-[14px] text-[#6B4700]">
					Consent was declined or withdrawn, so the exam is not available.
				</p>
			)}

			<form onSubmit={handleSubmit} className={card}>
				<p className="text-[16px] font-semibold text-[#0B1020]">Your parent or guardian</p>
				{sent && <p className="mt-3 rounded-[8px] bg-[#E6F6ED] px-4 py-3 text-[14px] text-[#145C35]">{sent.message}</p>}
				{devPath && (
					<p className="mt-3 rounded-[8px] bg-[#FFF7E6] px-4 py-3 text-[14px] text-[#6B4700]">
						Test mode link (not shown in production):{" "}
						<a href={devPath} className="font-semibold text-[#1776F0] underline">
							open guardian page
						</a>
					</p>
				)}
				<label className={labelClass}>Name</label>
				<input className={inputClass} value={guardianName} onChange={(e) => setGuardianName(e.target.value)} required />
				<label className={labelClass}>Mobile number</label>
				<input
					className={inputClass}
					type="tel"
					value={guardianPhone}
					onChange={(e) => setGuardianPhone(e.target.value)}
				/>
				<label className={labelClass}>Email (optional)</label>
				<input
					className={inputClass}
					type="email"
					value={guardianEmail}
					onChange={(e) => setGuardianEmail(e.target.value)}
				/>
				<button
					type="submit"
					disabled={loading}
					className="mt-5 flex w-full items-center justify-center rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50">
					{loading ? "Sending..." : "Send consent link to my parent"}
				</button>
			</form>

			<div className={card}>
				<p className="text-[15px] text-[#0B1020]">
					Has your school given you a code? Enter it to use your school&apos;s consent.
				</p>
				<button
					type="button"
					onClick={() => setShowRedeem(true)}
					className="mt-3 inline-flex items-center justify-center rounded-[4px] border border-[#868FA2] bg-white px-5 py-[10px] text-[14px] font-medium text-[#0B1020] hover:bg-[#F7F9FD]">
					I have a school code
				</button>
			</div>

			<button
				type="button"
				onClick={refresh}
				className="flex w-full items-center justify-center rounded-[4px] border border-[#868FA2] bg-white px-5 py-[10px] text-[14px] font-medium text-[#0B1020] hover:bg-[#F7F9FD]">
				I have been approved: refresh
			</button>

			{showRedeem && (
				<RedeemModal
					onClose={() => setShowRedeem(false)}
					onDone={() => {
						setShowRedeem(false);
						refresh();
					}}
				/>
			)}
		</div>
	);
}
