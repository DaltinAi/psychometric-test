"use client";

// Same as the B2C site: wraps pages in the 86vw frame (max 1680px) with hairline
// borders, so every page lines up with the navbar and footer.
export function PublicFrame({ children }: { children: React.ReactNode }) {
	return (
		<div className="relative mx-auto w-full border-x border-[#0B102014] bg-white lg:w-[86vw] lg:max-w-[1680px]">
			{children}
		</div>
	);
}
