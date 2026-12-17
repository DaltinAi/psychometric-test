"use client";
import { useCallback, useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import CommonAuth from "@/components/auth/CommonAuth";
import Loading from "@/components/common/Loading";
import SlideUpModal from "@/components/common/SlideUpModal";
import { useAuth } from "@/hook/useAuth";
import useToastNotification from "@/hook/useToastNotification";
import { getConsentText } from "@/store/feature/career-compass/consent/consentApi";
import {
	createStudentCodes,
	getSchool,
	getSchoolDashboard,
	getStudentListCsv,
	signConsentAttestation,
} from "@/store/feature/career-compass/school/schoolApi";
import useErrorToast from "@/hook/useErrorToast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { download } from "@/utils/download";

const STREAMS = ["MED", "SUPERMED", "NONMED", "COM", "ARTS"];
const card = "rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-5";
const inputClass =
	"w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]";
const labelClass = "mb-1.5 mt-4 block text-[14px] font-semibold text-[#0B1020]";
const primaryButton =
	"inline-flex items-center justify-center gap-2 rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50";
const outlineButton =
	"inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#868FA2] bg-white px-5 py-[10px] text-[14px] font-medium text-[#0B1020] transition hover:bg-[#F7F9FD]";

const CountTable = ({ counts }: { counts: Record<string, number> }) =>
	Object.keys(counts).length ? (
		<div>
			{Object.entries(counts)
				.sort((a, b) => b[1] - a[1])
				.map(([label, count]) => (
					<div key={label} className="flex justify-between border-b border-[#0B1020]/[0.08] py-1.5 last:border-0">
						<span className="text-[#0B1020]">{label}</span>
						<b className="text-[#0B1020]">{count}</b>
					</div>
				))}
		</div>
	) : (
		<p className="text-[13px] text-[#5B6275]">
			Not enough students yet (groups under 5 are hidden to protect privacy).
		</p>
	);

export default function CareerCompassSchool() {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const { isAnonymous, loading: authLoading } = useAuth();
	const { school, dashboard, error } = useAppSelector((state) => state.careerCompassSchool);
	useErrorToast(error);
	const [showAttestation, setShowAttestation] = useState(false);
	const [showCodes, setShowCodes] = useState(false);

	const load = useCallback(() => {
		dispatch(getSchool());
		dispatch(getSchoolDashboard());
	}, [dispatch]);

	useEffect(() => {
		if (!authLoading && !isAnonymous) {
			load();
		}
	}, [authLoading, isAnonymous, load]);

	if (authLoading) return <Loading />;

	if (isAnonymous) {
		return (
			<div className="mx-auto flex w-full max-w-[960px] flex-col gap-8 px-5 py-12 md:flex-row md:items-center md:py-20">
				<div className="flex-1">
					<span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
						<Building2 className="h-3.5 w-3.5" />
						School Portal
					</span>
					<h1 className="mt-3 text-[28px] font-bold leading-tight text-blue-950 sm:text-[36px]">
						Sign in to your school dashboard
					</h1>
					<p className="mt-3 max-w-[440px] text-[15px] leading-[24px] text-[#5B6275]">
						Manage parent consent attestations, issue student access codes, and track batch completion across
						streams.
					</p>
				</div>
				<div className="w-full max-w-[420px] rounded-2xl border border-[#0B1020]/[0.08] bg-white p-6 shadow-sm">
					<CommonAuth mode="inline" initialTab="login" />
				</div>
			</div>
		);
	}

	// Errors are shown as a toast (useErrorToast).
	if (error) return null;
	if (!school || !dashboard) return <Loading />;

	const stats = [
		[dashboard.codes.issued, "codes issued"],
		[dashboard.students.registered, "registered"],
		[dashboard.students.completed, "completed"],
		[dashboard.students.completionRate + "%", "completion"],
	];

	return (
		<div className="mx-auto w-full max-w-[1100px] px-5 pt-8 pb-16">
			<h1 className="text-[28px] font-bold text-[#0B1020] md:text-[34px]">{school.name}</h1>

			{!school.consentAttestation ? (
				<div className="my-4 flex flex-wrap items-center gap-3 rounded-[8px] bg-[#FFF7E6] px-4 py-3 text-[14px] text-[#6B4700]">
					<span>
						<b>Step 1: </b>Sign the consent attestation so students under 18 can start using school codes.
					</span>
					<button type="button" onClick={() => setShowAttestation(true)} className={primaryButton}>
						Sign now
					</button>
				</div>
			) : (
				<p className="my-4 rounded-[8px] bg-[#E6F6ED] px-4 py-3 text-[14px] text-[#145C35]">
					Consent attestation signed by {school.consentAttestation.signedBy}.
				</p>
			)}

			<div className="my-4 grid grid-cols-2 gap-3 md:grid-cols-4">
				{stats.map(([value, label]) => (
					<div key={label} className={`${card} text-center`}>
						<p className="text-[30px] font-bold text-[#1776F0]">{value ?? "–"}</p>
						<p className="text-[13px] text-[#5B6275]">{label}</p>
					</div>
				))}
			</div>

			<div className="flex flex-wrap gap-3">
				<button
					type="button"
					disabled={!school.consentAttestation}
					onClick={() => setShowCodes(true)}
					className={primaryButton}>
					Create codes
				</button>
				<button
					type="button"
					className={outlineButton}
					onClick={async () => {
						try {
							const csv = await dispatch(getStudentListCsv()).unwrap();
							download(typeof csv === "string" ? csv : JSON.stringify(csv), "text/csv", "students.csv");
						} catch (err) {
							showToast((err as { message?: string }).message ?? "Could not download the list.", "error");
						}
					}}>
					Student list
				</button>
			</div>

			<div className="mt-4 grid gap-4 md:grid-cols-3">
				<div className={card}>
					<p className="mb-2 text-[16px] font-semibold text-[#0B1020]">Students by stream</p>
					<CountTable counts={dashboard.byStream} />
				</div>
				<div className={card}>
					<p className="mb-2 text-[16px] font-semibold text-[#0B1020]">Most common top programs</p>
					<CountTable counts={dashboard.topPrograms} />
				</div>
				<div className={card}>
					<p className="mb-2 text-[16px] font-semibold text-[#0B1020]">Skills most students need to improve</p>
					<CountTable counts={dashboard.commonGaps} />
				</div>
			</div>
			<p className="mt-4 text-[15px] text-[#5B6275]">{dashboard.privacyNote}</p>

			{showAttestation && (
				<AttestationModal
					onClose={() => setShowAttestation(false)}
					onDone={() => {
						setShowAttestation(false);
						load();
					}}
				/>
			)}
			{showCodes && <CreateCodesModal onClose={() => setShowCodes(false)} />}
		</div>
	);
}

const AttestationModal = ({ onClose, onDone }: { onClose: () => void; onDone: () => void }) => {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const consentText = useAppSelector((state) => state.careerCompassConsent.text);
	const [signedBy, setSignedBy] = useState("");
	const [designation, setDesignation] = useState("");
	const [documentRef, setDocumentRef] = useState("");
	const [date, setDate] = useState("");
	const [acknowledge, setAcknowledge] = useState(false);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (!consentText) dispatch(getConsentText());
	}, [consentText, dispatch]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		try {
			await dispatch(signConsentAttestation({ signedBy, designation, documentRef, date, acknowledge })).unwrap();
			onDone();
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not sign the attestation.", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<SlideUpModal onClose={onClose} maxWidthClass="max-w-[560px]">
			<form onSubmit={handleSubmit}>
				{!consentText ? (
					<p className="text-[15px] text-[#5B6275]">Loading...</p>
				) : (
					<>
						<p className="text-[20px] font-semibold text-[#0B1020]">{consentText.school.title}</p>
						<p className="mt-2 text-[15px] text-[#5B6275]">{consentText.school.body}</p>
						<label className={labelClass}>Signed by</label>
						<input className={inputClass} value={signedBy} onChange={(e) => setSignedBy(e.target.value)} required />
						<label className={labelClass}>Designation</label>
						<input
							className={inputClass}
							value={designation}
							onChange={(e) => setDesignation(e.target.value)}
							required
						/>
						<label className={labelClass}>Consent document reference</label>
						<input
							className={inputClass}
							value={documentRef}
							onChange={(e) => setDocumentRef(e.target.value)}
							placeholder="e.g. Parent consent circular 12/2026"
							required
						/>
						<label className={labelClass}>Date</label>
						<input className={inputClass} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
						<label className="my-4 flex items-start gap-3 text-[15px] text-[#0B1020]">
							<input
								type="checkbox"
								checked={acknowledge}
								onChange={(e) => setAcknowledge(e.target.checked)}
								className="mt-1 size-5 accent-[#1776F0]"
							/>
							<span>I confirm the statements above on behalf of the school.</span>
						</label>
						<button type="submit" disabled={loading} className={`${primaryButton} w-full`}>
							{loading ? "Signing..." : "Sign attestation"}
						</button>
					</>
				)}
				<button type="button" onClick={onClose} className="mt-3 w-full py-2 text-[15px] font-medium text-[#0B1020]">
					Cancel
				</button>
			</form>
		</SlideUpModal>
	);
};

const CreateCodesModal = ({ onClose }: { onClose: () => void }) => {
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const [count, setCount] = useState("50");
	const [stream, setStream] = useState("");
	const [created, setCreated] = useState<{ count: number; csv: string } | null>(null);
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		try {
			const result = await dispatch(createStudentCodes({ count: Number(count), stream: stream || undefined })).unwrap();
			setCreated({ count: result.count, csv: "code\n" + result.codes.join("\n") });
		} catch (err) {
			showToast((err as { message?: string }).message ?? "Could not create codes.", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<SlideUpModal onClose={onClose}>
			<form onSubmit={handleSubmit}>
				<p className="text-[20px] font-semibold text-[#0B1020]">Create student codes</p>
				<p className="mt-1 text-[15px] text-[#5B6275]">Each code gives one student the full exam for free.</p>
				{created && (
					<div className="mt-3 rounded-[8px] bg-[#E6F6ED] px-4 py-3 text-[14px] text-[#145C35]">
						{created.count} codes created.{" "}
						<button
							type="button"
							onClick={() => download(created.csv, "text/csv", "career-compass-codes.csv")}
							className="font-semibold text-[#1776F0] underline">
							Download CSV
						</button>
					</div>
				)}
				<label className={labelClass}>How many</label>
				<input
					className={inputClass}
					type="number"
					min={1}
					max={2000}
					value={count}
					onChange={(e) => setCount(e.target.value)}
				/>
				<label className={labelClass}>Stream</label>
				<select className={inputClass} value={stream} onChange={(e) => setStream(e.target.value)}>
					<option value="">Any stream</option>
					{STREAMS.map((s) => (
						<option key={s} value={s}>
							{s}
						</option>
					))}
				</select>
				<button type="submit" disabled={loading} className={`${primaryButton} mt-5 w-full`}>
					{loading ? "Creating..." : "Create codes"}
				</button>
				<button type="button" onClick={onClose} className="mt-3 w-full py-2 text-[15px] font-medium text-[#0B1020]">
					Close
				</button>
			</form>
		</SlideUpModal>
	);
};
