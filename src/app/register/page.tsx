"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import ProfileSetupModal from "@/components/career-compass/ProfileSetupModal";
import { useQuery } from "@/hook/useQuery";
import { useAppSelector } from "@/store/hooks";

// Direct /register visits also render the 3-step ProfileSetupModal.
export default function CareerCompassProfileSetup() {
	const router = useRouter();
	const query = useQuery();
	const { me } = useAppSelector((state) => state.careerCompassProfile);

	useEffect(() => {
		if (me) router.replace("/home");
	}, [me, router]);

	return (
		<div className="min-h-[60vh]">
			<ProfileSetupModal sample={!!query?.sample} onClose={() => router.push("/")} />
		</div>
	);
}
