"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, GraduationCap, KeyRound, ShieldCheck, Sparkles, User } from "lucide-react";
import SlideUpModal from "@/components/common/SlideUpModal";
import { useAuth } from "@/hook/useAuth";
import useToastNotification from "@/hook/useToastNotification";
import { getExamOverview } from "@/store/feature/career-compass/exam/examApi";
import { createProfile, getMe } from "@/store/feature/career-compass/profile/profileApi";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

const inputClass =
	"w-full rounded-lg border border-[#0B1020]/15 bg-white px-3.5 py-2 text-[14.5px] text-[#0B1020] outline-none transition focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/20";

function calculateAge(dob: string): number | null {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
	const birth = new Date(`${dob}T00:00:00Z`);
	if (Number.isNaN(birth.getTime())) return null;
	const now = new Date();
	let age = now.getUTCFullYear() - birth.getUTCFullYear();
	const m = now.getUTCMonth() - birth.getUTCMonth();
	if (m < 0 || (m === 0 && now.getUTCDate() < birth.getUTCDate())) age--;
	return age;
}

interface ProfileSetupModalProps {
	sample?: boolean;
	onClose?: () => void;
}

export default function ProfileSetupModal({ sample = false, onClose }: ProfileSetupModalProps) {
	const router = useRouter();
	const dispatch = useAppDispatch();
	const { showToast } = useToastNotification();
	const { userDetails } = useAuth();
	const overview = useAppSelector((state) => state.careerCompassExam.overview);

	const [step, setStep] = useState(1);
	const [name, setName] = useState("");
	const [dateOfBirth, setDateOfBirth] = useState("");
	const [phone, setPhone] = useState("");
	const [email, setEmail] = useState("");
	const [fatherName, setFatherName] = useState("");
	const [fatherContact, setFatherContact] = useState("");
	const [institutionName, setInstitutionName] = useState("");
	const [gradeYear, setGradeYear] = useState("");
	const [classLevel, setClassLevel] = useState("12");
	const [stream, setStream] = useState("MED");
	const [schoolToken, setSchoolToken] = useState("");
	const [acceptTerms, setAcceptTerms] = useState(false);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (!overview) dispatch(getExamOverview());
	}, [overview, dispatch]);

	useEffect(() => {
		if (typeof window === "undefined") return;
		const fromUrl = new URLSearchParams(window.location.search).get("code")?.trim();
		const fromStorage = window.sessionStorage.getItem("edvia_invite_school_code")?.trim();
		const prefill = (fromUrl || fromStorage || "").toUpperCase();
		if (prefill && !schoolToken) {
			setSchoolToken(prefill);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		if (userDetails?.firstName && !name) {
			setName([userDetails.firstName, userDetails.lastName].filter(Boolean).join(" "));
		}
		if (userDetails?.phone && !phone) {
			setPhone(userDetails.phone);
		}
		if (userDetails?.email && !email) {
			setEmail(userDetails.email);
		}
	}, [userDetails, name, phone, email]);

	// Ensure default stream matches an available backend stream ID.
	useEffect(() => {
		if (overview?.streams?.length && !overview.streams.some((s) => s.id === stream)) {
			setStream(overview.streams[0].id);
		}
	}, [overview, stream]);

	const age = useMemo(() => calculateAge(dateOfBirth), [dateOfBirth]);
	const isMinor = age !== null && age < 18;
	const isClass10 = classLevel === "10";

	const nextStep = () => {
		if (step === 1) {
			if (!name.trim()) {
				showToast("Please enter your full name.", "error");
				return;
			}
			if (!dateOfBirth || age === null) {
				showToast("Please enter a valid date of birth.", "error");
				return;
			}
			if (age < 10 || age > 30) {
				showToast("This assessment is built for Class 9–12 students. Please check your date of birth.", "error");
				return;
			}
		}
		if (step === 2 && !isClass10 && !stream) {
			showToast("Please select your stream.", "error");
			return;
		}
		setStep((s) => Math.min(3, s + 1));
	};

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!acceptTerms) {
			showToast("Please agree to the terms and privacy policy.", "error");
			return;
		}
		setLoading(true);
		try {
			const result = await dispatch(
				createProfile({
					name: name.trim(),
					email: email.trim() || userDetails?.email || undefined,
					dateOfBirth,
					classLevel: Number(classLevel),
					stream: isClass10 ? "" : stream,
					gradeYear: gradeYear.trim() || `Class ${classLevel}`,
					phone: phone.trim() || userDetails?.phone || undefined,
					institutionName: institutionName.trim() || undefined,
					fatherName: fatherName.trim() || undefined,
					fatherContact: fatherContact.trim() || undefined,
					schoolToken: schoolToken.trim() || undefined,
					acceptTerms,
				}),
			).unwrap();
			if (typeof window !== "undefined") {
				window.sessionStorage.removeItem("edvia_invite_school_code");
			}
			await dispatch(getMe());
			if (result?.next === "guardian_consent") {
				router.push("/consent");
			} else {
				router.replace("/home" + (sample ? "?sample=1" : ""));
			}
		} catch (error) {
			const err = error as { status?: number; message?: string };
			// If profile already exists (409), smoothly refresh and enter dashboard.
			if (err.status === 409) {
				await dispatch(getMe());
				router.replace("/home" + (sample ? "?sample=1" : ""));
				return;
			}
			showToast(err.message ?? "Could not save your profile.", "error");
		} finally {
			setLoading(false);
		}
	};

	return (
		<SlideUpModal onClose={onClose ?? (() => {})} maxWidthClass="max-w-[540px]">
			<div className="flex items-center justify-between gap-2">
				<span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
					<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
					Step {step} of 3
				</span>
				{onClose && (
					<button
						type="button"
						onClick={onClose}
						aria-label="Close profile setup"
						className="rounded px-2 py-1 text-xs font-medium text-[#5B6275] hover:text-[#0B1020] focus-visible:outline-2 focus-visible:outline-blue-600">
						Close
					</button>
				)}
			</div>

			<div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={3}>
				<motion.div
					className="h-full rounded-full bg-blue-600"
					initial={false}
					animate={{ width: `${(step / 3) * 100}%` }}
					transition={{ duration: 0.25 }}
				/>
			</div>

			<form onSubmit={handleSubmit} className="mt-5">
				<AnimatePresence mode="wait">
					{step === 1 && (
						<motion.div
							key="step1"
							initial={{ opacity: 0, x: 14 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: -14 }}
							transition={{ duration: 0.18 }}>
							<div className="flex items-center gap-2 text-blue-700">
								<User className="h-5 w-5" aria-hidden="true" />
								<h2 className="text-xl font-bold text-[#0B1020]">First, tell us about you</h2>
							</div>
							<p className="mt-1 text-sm text-[#5B6275]">Only name and date of birth are required; contact and parent details are optional.</p>

							<div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div>
									<label htmlFor="ps-name" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
										Full Name *
									</label>
									<input
										id="ps-name"
										className={inputClass}
										value={name}
										onChange={(e) => setName(e.target.value)}
										placeholder="e.g. Aarav Sharma"
										required
										maxLength={80}
										autoComplete="name"
									/>
								</div>

								<div>
									<label htmlFor="ps-dob" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
										Date of Birth *
									</label>
									<input
										id="ps-dob"
										className={inputClass}
										type="date"
										value={dateOfBirth}
										onChange={(e) => setDateOfBirth(e.target.value)}
										required
									/>
								</div>
							</div>

							<div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div>
									<label htmlFor="ps-phone" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
										Mobile <span className="font-normal normal-case text-[#7A8194]">(optional)</span>
									</label>
									<input
										id="ps-phone"
										className={inputClass}
										type="tel"
										value={phone}
										onChange={(e) => setPhone(e.target.value)}
										placeholder="+91 98765 43210"
										maxLength={20}
										autoComplete="tel"
									/>
								</div>

								<div>
									<label htmlFor="ps-email" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
										Email <span className="font-normal normal-case text-[#7A8194]">(optional)</span>
									</label>
									<input
										id="ps-email"
										className={inputClass}
										type="email"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										placeholder="student@email.com"
										maxLength={254}
										autoComplete="email"
									/>
								</div>
							</div>

							<div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div>
									<label htmlFor="ps-father-name" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
										Father Name <span className="font-normal normal-case text-[#7A8194]">(optional)</span>
									</label>
									<input
										id="ps-father-name"
										className={inputClass}
										value={fatherName}
										onChange={(e) => setFatherName(e.target.value)}
										placeholder="e.g. Rajesh Sharma"
										maxLength={80}
									/>
								</div>

								<div>
									<label htmlFor="ps-father-contact" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
										Father Contact <span className="font-normal normal-case text-[#7A8194]">(optional)</span>
									</label>
									<input
										id="ps-father-contact"
										className={inputClass}
										type="tel"
										value={fatherContact}
										onChange={(e) => setFatherContact(e.target.value)}
										placeholder="+91 98765 43210"
										maxLength={20}
									/>
								</div>
							</div>

							{isMinor ? (
								<p className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
									<ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
									Since you&apos;re under 18, a parent or guardian will approve next (unless you have a school code).
								</p>
							) : (
								<p className="mt-2.5 text-xs text-[#5B6275]">
									Under 18? A parent or guardian approves before the full exam starts.
								</p>
							)}
						</motion.div>
					)}

					{step === 2 && (
						<motion.div
							key="step2"
							initial={{ opacity: 0, x: 14 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: -14 }}
							transition={{ duration: 0.18 }}>
							<div className="flex items-center gap-2 text-blue-700">
								<GraduationCap className="h-5 w-5" aria-hidden="true" />
								<h2 className="text-xl font-bold text-[#0B1020]">Pick your grade, stream &amp; school</h2>
							</div>
							<p className="mt-1 text-sm text-[#5B6275]">We&apos;ll tailor the questions to your subjects.</p>

							<span className="mt-4 mb-2 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
								Grade / Class *
							</span>
							<div className="grid grid-cols-3 gap-2" role="group" aria-label="Grade or class">
								{["10", "11", "12"].map((cls) => {
									const active = classLevel === cls;
									return (
										<button
											key={cls}
											type="button"
											aria-pressed={active}
											onClick={() => setClassLevel(cls)}
											className={`flex items-center justify-center gap-1.5 rounded-xl border-2 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-blue-600 ${
												active
													? "border-blue-600 bg-blue-50 text-blue-800"
													: "border-[#0B1020]/10 bg-white text-[#0B1020] hover:border-blue-300"
											}`}>
											{active && <Check className="h-4 w-4" aria-hidden="true" />}
											Class {cls}
										</button>
									);
								})}
							</div>

							<div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div>
									<label htmlFor="ps-institution" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
										School / College <span className="font-normal normal-case text-[#7A8194]">(optional)</span>
									</label>
									<input
										id="ps-institution"
										className={inputClass}
										value={institutionName}
										onChange={(e) => setInstitutionName(e.target.value)}
										placeholder="e.g. Delhi Public School"
										maxLength={140}
									/>
								</div>
								<div>
									<label htmlFor="ps-grade-year" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
										Grade / Year <span className="font-normal normal-case text-[#7A8194]">(optional)</span>
									</label>
									<input
										id="ps-grade-year"
										className={inputClass}
										value={gradeYear}
										onChange={(e) => setGradeYear(e.target.value)}
										placeholder={`e.g. Class ${classLevel} or 1st Year`}
										maxLength={60}
									/>
								</div>
							</div>

							{isClass10 ? (
								<div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-900">
									No stream needed for Class 10. This assessment helps you figure out which stream fits you best for
									Class 11 &amp; 12!
								</div>
							) : (
								<>
									<span className="mt-4 mb-2 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
										Stream *
									</span>
									<div className="grid max-h-[210px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2" role="group" aria-label="Academic stream">
										{(overview?.streams ?? []).map((item) => {
											const active = item.id === stream;
											return (
												<button
													key={item.id}
													type="button"
													aria-pressed={active}
													onClick={() => setStream(item.id)}
													className={`rounded-xl border-2 p-3 text-left transition focus-visible:outline-2 focus-visible:outline-blue-600 ${
														active
															? "border-blue-600 bg-blue-50/70"
															: "border-[#0B1020]/10 bg-white hover:border-blue-300"
													}`}>
													<div className="flex items-center justify-between gap-1">
														<span className="text-sm font-semibold text-[#0B1020]">{item.name}</span>
														{active && <Check className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />}
													</div>
													<span className="mt-0.5 block text-xs text-[#5B6275]">{item.subjects}</span>
												</button>
											);
										})}
									</div>
								</>
							)}
						</motion.div>
					)}

					{step === 3 && (
						<motion.div
							key="step3"
							initial={{ opacity: 0, x: 14 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: -14 }}
							transition={{ duration: 0.18 }}>
							<div className="flex items-center gap-2 text-blue-700">
								<KeyRound className="h-5 w-5" aria-hidden="true" />
								<h2 className="text-xl font-bold text-[#0B1020]">Almost ready!</h2>
							</div>
							<p className="mt-1 text-sm text-[#5B6275]">
								Optional school access code, then you&apos;re all set to begin.
							</p>

							<label htmlFor="ps-school-code" className="mt-4 mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5B6275]">
								School code (optional)
							</label>
							<input
								id="ps-school-code"
								className={inputClass}
								value={schoolToken}
								onChange={(e) => setSchoolToken(e.target.value)}
								placeholder="EDV-XXXXXXXX"
								autoCapitalize="characters"
							/>
							<p className="mt-1.5 text-xs text-[#5B6275]">
								If your school gave you a code, enter it to unlock the full exam for free
								{isMinor ? " and skip separate guardian approval." : "."}
							</p>

							<label className="mt-5 flex items-start gap-3 rounded-xl border border-[#0B1020]/10 bg-slate-50/70 p-3.5 text-sm text-[#0B1020]">
								<input
									type="checkbox"
									checked={acceptTerms}
									onChange={(e) => setAcceptTerms(e.target.checked)}
									className="mt-0.5 size-4 accent-blue-600"
								/>
								<span>I agree to the terms and privacy policy.</span>
							</label>
						</motion.div>
					)}
				</AnimatePresence>

				<div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
					{step > 1 ? (
						<button
							type="button"
							onClick={() => setStep((s) => s - 1)}
							className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#0B1020]/15 bg-white px-4 text-sm font-medium text-[#0B1020] hover:bg-slate-50">
							<ArrowLeft className="h-4 w-4" />
							Back
						</button>
					) : (
						<span />
					)}

					{step < 3 ? (
						<button
							type="button"
							onClick={nextStep}
							className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700">
							Next
							<ArrowRight className="h-4 w-4" />
						</button>
					) : (
						<button
							type="submit"
							disabled={loading}
							className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50">
							{loading ? "Saving..." : "Start my journey"}
							<ArrowRight className="h-4 w-4" />
						</button>
					)}
				</div>
			</form>
		</SlideUpModal>
	);
}
