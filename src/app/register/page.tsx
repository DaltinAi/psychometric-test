"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/hook/useAuth";
import { useQuery } from "@/hook/useQuery";
import useToastNotification from "@/hook/useToastNotification";
import { getExamOverview } from "@/store/feature/career-compass/exam/examApi";
import { createProfile, getMe } from "@/store/feature/career-compass/profile/profileApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const inputClass =
	"w-full rounded-[4px] border border-[#0B1020]/[0.15] bg-white px-3 py-[11px] text-[15px] text-[#0B1020] outline-none focus:border-[#1776F0]";
const labelClass = "mb-1.5 mt-4 block text-[14px] font-semibold text-[#0B1020]";

// First visit after Edvia sign-in: create the Career Compass profile.
export default function CareerCompassProfileSetup() {
	const router = useRouter();
	const dispatch = useAppDispatch();
	const query = useQuery();
	const { showToast } = useToastNotification();
	const { userDetails } = useAuth();
	const overview = useAppSelector((state) => state.careerCompassExam.overview);
	const { me } = useAppSelector((state) => state.careerCompassProfile);

	const [name, setName] = useState("");
	const [dateOfBirth, setDateOfBirth] = useState("");
	const [classLevel, setClassLevel] = useState("12");
	const [stream, setStream] = useState("MED");
	const [schoolToken, setSchoolToken] = useState("");
	const [acceptTerms, setAcceptTerms] = useState(false);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (!overview) dispatch(getExamOverview());
	}, [overview, dispatch]);

	useEffect(() => {
		if (userDetails?.firstName && !name)
			setName([userDetails.firstName, userDetails.lastName].filter(Boolean).join(" "));
	}, [userDetails, name]);

	// Already has a profile.
	useEffect(() => {
		if (me) router.replace("/home");
	}, [me, router]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		try {
			const result = await dispatch(
				createProfile({
					name,
					dateOfBirth,
					classLevel: Number(classLevel),
					stream,
					phone: userDetails?.phone || undefined,
					schoolToken: schoolToken || undefined,
					acceptTerms,
				}),
			).unwrap();
			await dispatch(getMe());
			router.push(result?.next === "guardian_consent" ? "/consent" : "/home" + (query?.sample ? "?sample=1" : ""));
		} catch (error) {
			showToast((error as { message?: string }).message ?? "Could not save your profile.", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="mx-auto w-full max-w-[560px] px-5 pt-10 pb-16">
			<form onSubmit={handleSubmit} className="rounded-[8px] border border-[#0B1020]/[0.08] bg-white p-7">
				<h1 className="text-[24px] font-bold text-[#0B1020]">Set up Career Compass</h1>
				<p className="mt-1 text-[15px] text-[#5B6275]">A few details so we can pick the right exam for you.</p>

				<label className={labelClass}>Your name</label>
				<input
					className={inputClass}
					value={name}
					onChange={(e) => setName(e.target.value)}
					required
					maxLength={80}
					autoComplete="name"
				/>

				<label className={labelClass}>Date of birth</label>
				<input
					className={inputClass}
					type="date"
					value={dateOfBirth}
					onChange={(e) => setDateOfBirth(e.target.value)}
					required
				/>
				<small className="mt-1 block text-[13px] text-[#5B6275]">
					Students under 18 need a parent or guardian to say yes.
				</small>

				<label className={labelClass}>Class</label>
				<select className={inputClass} value={classLevel} onChange={(e) => setClassLevel(e.target.value)}>
					<option value="11">Class 11</option>
					<option value="12">Class 12</option>
				</select>

				<label className={labelClass}>Your stream</label>
				<div className="grid grid-cols-2 gap-2.5">
					{(overview?.streams ?? []).map((item) => (
						<button
							key={item.id}
							type="button"
							onClick={() => setStream(item.id)}
							className={`rounded-[8px] border-2 p-3 text-left transition ${
								item.id === stream
									? "border-[#1776F0] bg-[#E8F1FD]"
									: "border-[#0B1020]/[0.08] bg-white hover:border-[#1776F0]/40"
							}`}>
							<span className="block text-[15px] font-semibold text-[#0B1020]">{item.name}</span>
							<span className="mt-0.5 block text-[13px] text-[#5B6275]">{item.subjects}</span>
						</button>
					))}
				</div>

				<label className={labelClass}>School code (if your school gave you one)</label>
				<input
					className={inputClass}
					value={schoolToken}
					onChange={(e) => setSchoolToken(e.target.value)}
					placeholder="EDV-XXXXXXXX"
					autoCapitalize="characters"
				/>
				<small className="mt-1 block text-[13px] text-[#5B6275]">A school code makes the full exam free.</small>

				<label className="my-4 flex items-start gap-3 text-[15px] text-[#0B1020]">
					<input
						type="checkbox"
						checked={acceptTerms}
						onChange={(e) => setAcceptTerms(e.target.checked)}
						className="mt-1 size-5 accent-[#1776F0]"
					/>
					<span>I agree to the terms and privacy policy.</span>
				</label>

				<button
					type="submit"
					disabled={loading}
					className="flex w-full items-center justify-center rounded-[4px] bg-[linear-gradient(135deg,#5240B4_0%,#1464D0_100%)] px-5 py-[11px] text-[14px] font-semibold text-white shadow-[0_12px_30px_0_#1776F040] transition-opacity duration-200 hover:opacity-90 disabled:opacity-50">
					{loading ? "Saving..." : "Continue"}
				</button>
			</form>
		</div>
	);
}
