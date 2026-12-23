import Image from "next/image";
import Link from "next/link";

const SCHOOL_APP_URL = (
	process.env.NEXT_PUBLIC_SCHOOL_APP_URL ||
	(process.env.NODE_ENV === "development" ? "http://localhost:3001" : "")
).replace(/\/$/, "");

const CommonFooter = () => (
	<footer className="py-10">
		<div className="mx-auto flex w-full flex-col items-center justify-between gap-4 px-5 text-sm text-[#64748B] sm:px-8 md:flex-row lg:px-[28px]">
			<Link href="/" className="flex shrink-0 items-center gap-2">
				<Image
					src="/logo/png/sideLogoDark.png"
					alt="Edvia"
					width={624}
					height={180}
					className="h-9 w-auto rounded-md"
				/>
			</Link>
			<div className="flex flex-wrap items-center gap-5">
				{SCHOOL_APP_URL && (
					<a href={SCHOOL_APP_URL} className="font-medium text-[#0B1020] transition-colors hover:text-blue-700">
						School Portal
					</a>
				)}
				<p>Understand yourself. Grow with intention.</p>
			</div>
		</div>
	</footer>
);

export default CommonFooter;
