export function BackgroundGlow() {
	return (
		<div className="pointer-events-none absolute inset-0 overflow-hidden">
			<div
				className="absolute top-[-150px] left-1/2 -translate-x-1/2 rounded-full bg-emerald-500/20"
				style={{ width: 600, height: 600, filter: "blur(120px)" }}
			/>
			<div
				className="absolute top-0 right-[-100px] rounded-full bg-blue-500/10"
				style={{ width: 400, height: 400, filter: "blur(100px)" }}
			/>
			<div
				className="absolute bottom-0 left-[-100px] rounded-full bg-emerald-500/10"
				style={{ width: 500, height: 500, filter: "blur(100px)" }}
			/>
		</div>
	);
}
