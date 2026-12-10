"use client";
import { use, useEffect, useState } from "react";
import Loading from "@/components/common/Loading";
import useToastNotification from "@/hook/useToastNotification";
import {
	answerGuardianRequest,
	getGuardianRequest,
	revokeGuardianConsent,
} from "@/store/feature/career-compass/consent/consentApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const RELATIONS = ["mother", "father", "legal_guardian", "other"];
const inputClass =
	"w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]";
const labelClass = "mb-1.5 mt-4 block text-[14px] font-semibold text-[#0B1020]";
const card = "my-4 rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5";

// Page the parent/guardian opens from the consent link. No sign-in needed.
export default function GuardianConsent({ params }: { params: Promise<{ token: string }> }) {
	const { token } = use(params);
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const { guardianRequest: info, error } = useAppSelector((state) => state.careerCompassConsent);
	useErrorToast(error);
	const [name, setName] = useState("");
	const [relation, setRelation] = useState("mother");
	const [checks, setChecks] = useState<Record<string, boolean>>({});
	const [answered, setAnswered] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		dispatch(getGuardianRequest(token));
	}, [token, dispatch]);

	useEffect(() => {
		if (info?.guardianName) setName(info.guardianName);
	}, [info]);

	const answer = async (accept: boolean) => {
		setLoading(true);
		try {
			const result = await dispatch(
				answerGuardianRequest({
					token,
					guardianName: name,
					relation,
					accept,
					confirmAdult: !!checks.confirmAdult,
					shareWithSchool: !!checks.shareWithSchool,
					counsellorAccess: !!checks.counsellorAccess,
				}),
			).unwrap();
			setAnswered(result.message);
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not save your answer.", "error");
		} finally {
			setLoading(false);
		}
	};

	// Errors are shown as a toast (useErrorToast); the Back bar stays on screen.
	if (error) return null;
	if (!info) return <Loading />;

	if (answered)
		return (
			<div className="mx-auto w-full max-w-[760px] px-5 py-10">
				<p className="rounded-[8px] bg-[#E6F6ED] px-4 py-3 text-[15px] text-[#145C35]">{answered}</p>
			</div>
		);

	if (info.status !== "pending")
		return (
			<div className="mx-auto w-full max-w-[760px] px-5 py-10">
				<div className={card}>
					<h1 className="text-[22px] font-bold text-[#0B1020]">This request has been answered</h1>
					<p className="mt-2 text-[15px] text-[#5B6275]">Status: {info.status}.</p>
					{info.status === "granted" && (
						<button
							type="button"
							onClick={async () => {
								await dispatch(revokeGuardianConsent(token));
								dispatch(getGuardianRequest(token));
							}}
							className="mt-4 inline-flex items-center justify-center rounded-[4px] border border-[#868FA2] bg-white px-5 py-[10px] text-[14px] font-medium text-[#0B1020] hover:bg-[#F7F9FD]">
							Withdraw my consent
						</button>
					)}
				</div>
			</div>
		);

	const text = info.text;
	return (
		<div className="mx-auto w-full max-w-[760px] px-5 pt-8 pb-16">
			<div className={card}>
				<h1 className="text-[22px] font-bold text-[#0B1020]">{text.title}</h1>
				<p className="mt-2 mb-4 text-[15px] leading-[24px] text-[#0B1020]">
					{text.intro.replace("{studentName}", info.studentFirstName)}
				</p>
				{text.sections.map((section: { heading: string; body: string }) => (
					<div key={section.heading} className="mb-3">
						<p className="text-[16px] font-semibold text-[#0B1020]">{section.heading}</p>
						<p className="text-[15px] leading-[24px] text-[#5B6275]">{section.body}</p>
					</div>
				))}
			</div>
			<div className={card}>
				<label className={labelClass}>Your name</label>
				<input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />
				<label className={labelClass}>Relationship</label>
				<select className={inputClass} value={relation} onChange={(e) => setRelation(e.target.value)}>
					{RELATIONS.map((r) => (
						<option key={r} value={r}>
							{r.replace("_", " ")}
						</option>
					))}
				</select>
				<div className="mt-3">
					{Object.entries(text.checkboxes as Record<string, string>).map(([key, label]) => (
						<label key={key} className="my-3 flex items-start gap-3 text-[15px] text-[#0B1020]">
							<input
								type="checkbox"
								checked={!!checks[key]}
								onChange={(e) => setChecks({ ...checks, [key]: e.target.checked })}
								className="mt-1 size-5 accent-[#1776F0]"
							/>
							<span>{label}</span>
						</label>
					))}
				</div>
				<button
					type="button"
					disabled={loading}
					onClick={() => answer(true)}
					className="flex w-full items-center justify-center rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50">
					I agree
				</button>
				<button
					type="button"
					disabled={loading}
					onClick={() => answer(false)}
					className="mt-2 flex w-full items-center justify-center rounded-[4px] border border-[#868FA2] bg-white px-5 py-[10px] text-[14px] font-medium text-[#0B1020] hover:bg-[#F7F9FD] disabled:opacity-50">
					I do not agree
				</button>
			</div>
		</div>
	);
}
