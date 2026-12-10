import Image from "next/image";
import Link from "next/link";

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
			<p>Understand yourself. Grow with intention.</p>
		</div>
	</footer>
);

export default CommonFooter;
