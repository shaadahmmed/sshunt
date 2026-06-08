import { Img, Section } from "react-email";

type Props = {
	src: string;
	alt?: string;
	bg?: string;
	iconSize?: number;
	padding?: number;
	borderRadius?: number;
};

export function BadgeIcon({
	src,
	alt = "",
	bg = "#d1fae5",
	iconSize = 28,
	padding = 14,
	borderRadius = 14,
}: Props) {
	return (
		<Section style={{ textAlign: "center", marginBottom: "32px" }}>
			<Img
				src={src}
				alt={alt}
				width={iconSize}
				style={{
					display: "inline-block",
					padding: `${padding}px`,
					backgroundColor: bg,
					borderRadius: `${borderRadius}px`,
				}}
			/>
		</Section>
	);
}
