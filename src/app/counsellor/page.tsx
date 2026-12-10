"use client";
import { useEffect } from "react";
import Loading from "@/components/common/Loading";
import useToastNotification from "@/hook/useToastNotification";
import { getLead, getLeads, updateLeadStatus } from "@/store/feature/career-compass/counsellor/counsellorApi";
import { clearLeadDetail } from "@/store/feature/career-compass/counsellor/counsellorSlice";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import type { Loose } from "@/store/types/careerCompassTypes";

const STATUSES = ["contacted", "in_progress", "enrolled", "closed"];

// Students who asked for a counsellor call from their report.
export default function CareerCompassCounsellor() {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const { leads, leadDetail, error } = useAppSelector((state) => state.careerCompassCounsellor);
	useErrorToast(error);

	useEffect(() => {
		dispatch(getLeads());
	}, [dispatch]);

	const updateStatus = async (leadId: string, status: string) => {
		try {
			await dispatch(updateLeadStatus({ leadId, status })).unwrap();
			dispatch(getLeads());
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not update.", "error");
		}
	};

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!leads) return <Loading />;

	return (
		<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-16">
			<h1 className="text-[28px] font-bold text-[#0B1020] md:text-[34px]">Student requests</h1>
			{leads.length ? (
				leads.map((lead: Loose) => (
					<div key={lead.id} className="my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5">
						<div className="flex items-center justify-between gap-3">
							<p className="font-semibold text-[#0B1020]">{lead.student.name}</p>
							<span className="rounded-full bg-[#E8F1FD] px-3 py-0.5 text-[13px] font-semibold text-[#1464D0]">
								{lead.status}
							</span>
						</div>
						<p className="mt-1 text-[15px] text-[#5B6275]">
							{lead.student.stream} · Class {lead.student.classLevel} · {lead.topic} · {lead.phone || ""}
						</p>
						{lead.note && <p className="mt-2 text-[15px] text-[#0B1020]">{lead.note}</p>}
						<div className="mt-3 flex flex-wrap gap-2">
							{STATUSES.map((status) => (
								<button
									key={status}
									type="button"
									onClick={() => updateStatus(lead.id, status)}
									className="inline-flex items-center justify-center rounded-[4px] border border-[#868FA2] bg-white px-3 py-[6px] text-[13px] font-medium text-[#0B1020] hover:bg-[#F7F9FD]">
									{status.replace("_", " ")}
								</button>
							))}
						</div>
						<button
							type="button"
							onClick={() => dispatch(getLead(lead.id))}
							className="mt-3 text-[14px] font-medium text-[#1776F0] hover:underline">
							View report
						</button>
					</div>
				))
			) : (
				<div className="my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5 text-[15px] text-[#5B6275]">
					No requests yet.
				</div>
			)}

			{leadDetail && (
				<div
					className="fixed inset-0 z-[80] flex items-end justify-center bg-[#0B1020]/50 md:items-center"
					onClick={() => dispatch(clearLeadDetail())}>
					<div
						className="w-full max-w-[480px] rounded-t-[12px] bg-white p-6 md:rounded-[12px]"
						onClick={(e) => e.stopPropagation()}>
						<p className="text-[20px] font-semibold text-[#0B1020]">{leadDetail.student.name}</p>
						<p className="mt-2 mb-2 text-[15px] text-[#0B1020]">
							{leadDetail.report ? leadDetail.report.headline : "No report"}
						</p>
						{leadDetail.report?.topPrograms.slice(0, 5).map((program: Loose) => (
							<p key={program.programId ?? program.name} className="text-[15px] text-[#5B6275]">
								{program.name} - {Math.round(program.fit)}%
							</p>
						))}
						<button
							type="button"
							onClick={() => dispatch(clearLeadDetail())}
							className="mt-4 w-full py-2 text-[15px] font-medium text-[#0B1020]">
							Close
						</button>
					</div>
				</div>
			)}
		</div>
	);
}
