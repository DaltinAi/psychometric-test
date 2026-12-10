// Radar chart of the six interest scores (0 to 100).
const InterestRadar = ({ items }: { items: { name: string; score: number }[] }) => {
	const n = items.length;
	const c = 130;
	const R = 90;
	const point = (i: number, r: number) => {
		const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
		return [c + r * Math.cos(a), c + r * Math.sin(a)];
	};
	const polygon = (radius: (i: number) => number) => items.map((_, i) => point(i, radius(i)).join(",")).join(" ");

	return (
		<svg
			viewBox="0 0 260 260"
			className="mx-auto block w-full max-w-[320px]"
			role="img"
			aria-label={"Interest profile: " + items.map((i) => `${i.name} ${Math.round(i.score)}`).join(", ")}>
			{[0.33, 0.66, 1].map((f) => (
				<polygon key={f} points={polygon(() => R * f)} fill="none" stroke="#dbe5f3" />
			))}
			{items.map((_, i) => (
				<line key={i} x1={c} y1={c} x2={point(i, R)[0]} y2={point(i, R)[1]} stroke="#e5ecf6" />
			))}
			<polygon
				points={polygon((i) => (R * Math.max(4, items[i].score)) / 100)}
				fill="rgba(23,118,240,.25)"
				stroke="#1776f0"
				strokeWidth={2}
			/>
			{items.map((item, i) => {
				const [x, y] = point(i, R + 22);
				return (
					<text key={i} x={x} y={y + 4} textAnchor="middle" fontSize={11} fill="#0B1020" fontWeight={600}>
						{item.name.split(" ")[0].slice(0, 12) + " " + Math.round(item.score)}
					</text>
				);
			})}
		</svg>
	);
};

export default InterestRadar;
