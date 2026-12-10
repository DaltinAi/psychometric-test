/* eslint-disable @typescript-eslint/no-explicit-any */
// Table / passage / pair shown above a question.
export default function Stimulus({ s }: { s?: any }) {
	if (!s) return null;
	if (s.type === "table")
		return (
			<div className="my-3 overflow-x-auto">
				{s.caption && <small className="text-[#5B6275]">{s.caption}</small>}
				<table className="w-full border-collapse text-[15px]">
					<thead>
						<tr>
							{s.head.map((c: string, i: number) => (
								<th key={i} className="border border-[#0B1020]/[0.08] bg-[#E8F1FD] px-3 py-1.5 text-left">
									{c}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{s.rows.map((r: unknown[], i: number) => (
							<tr key={i}>
								{r.map((c, j) => (
									<td key={j} className="border border-[#0B1020]/[0.08] px-3 py-1.5">
										{String(c)}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		);
	if (s.type === "passage")
		return (
			<div className="my-3 rounded-[8px] border-l-4 border-[#1776F0] bg-[#F7F9FD] px-4 py-3 text-[15px] leading-[24px]">
				{s.text}
			</div>
		);
	if (s.type === "pair")
		return (
			<div className="my-3 space-y-1.5 font-mono text-[15px]">
				<div className="rounded-[8px] bg-[#F7F9FD] p-2.5">A: {s.a}</div>
				<div className="rounded-[8px] bg-[#F7F9FD] p-2.5">B: {s.b}</div>
			</div>
		);
	return null;
}
