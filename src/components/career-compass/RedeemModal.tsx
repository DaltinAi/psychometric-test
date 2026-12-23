"use client";
import { useEffect, useState } from "react";
import SlideUpModal from "@/components/common/SlideUpModal";
import useToastNotification from "@/hook/useToastNotification";
import { redeemSchoolCode } from "@/store/feature/career-compass/profile/profileApi";
import { useAppDispatch } from "@/store/hooks";

// Enter a school code to unlock the full exam and use the school's consent.
const RedeemModal = ({ onClose, onDone }: { onClose: () => void; onDone: () => void }) => {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const [code, setCode] = useState("");
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (typeof window === "undefined") return;
		const fromStorage = window.sessionStorage.getItem("edvia_invite_school_code")?.trim();
		if (fromStorage) setCode(fromStorage.toUpperCase());
	}, []);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		try {
			await dispatch(redeemSchoolCode({ code })).unwrap();
			if (typeof window !== "undefined") {
				window.sessionStorage.removeItem("edvia_invite_school_code");
			}
			showToast("School code applied.", "success");
			onDone();
		} catch (error) {
			showToast((error as { message?: string }).message ?? "Could not use this code.", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<SlideUpModal onClose={onClose}>
			<form onSubmit={handleSubmit}>
				<p className="text-[20px] font-semibold text-[#0B1020]">School code</p>
				<p className="mt-1 text-[14px] text-[#5B6275]">A school code makes the full exam free.</p>
				<input
					value={code}
					onChange={(event) => setCode(event.target.value)}
					placeholder="EDV-XXXXXXXX"
					autoCapitalize="characters"
					required
					className="mt-4 w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]"
				/>
				<button
					type="submit"
					disabled={loading}
					className="mt-4 flex w-full items-center justify-center rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50">
					{loading ? "Checking..." : "Use code"}
				</button>
				<button
					type="button"
					onClick={onClose}
					className="mt-3 w-full py-2 text-center text-[15px] font-medium text-[#0B1020]">
					Cancel
				</button>
			</form>
		</SlideUpModal>
	);
};

export default RedeemModal;
