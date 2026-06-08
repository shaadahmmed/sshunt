import { Button, Column, Img, Row, Section, Text } from "react-email";
import { EmailLayout } from "./_components/EmailLayout";

const LOGO_SRC =
	"https://res.cloudinary.com/dsegfgrpm/image/upload/v1777306322/logo_qudvrk.png";

const features = [
	{
		emoji: "🎓",
		title: "Discover Scholarships",
		description:
			"Browse thousands of verified scholarships matched to your profile — no scams, ever.",
	},
	{
		emoji: "📋",
		title: "Track Applications",
		description:
			"Follow every step from submission to final decision in one place.",
	},
	{
		emoji: "💬",
		title: "Connect with Alumni",
		description:
			"Get real guidance from students who already won scholarships you are targeting.",
	},
] as const;

export interface WelcomeEmailProps {
	name?: string;
}

export const WelcomeEmail = ({ name = "Alex" }: WelcomeEmailProps) => (
	<EmailLayout preview={`Welcome to Scholarship Hunt, ${name}!`}>
		{/* Logo hero */}
		<Section style={{ textAlign: "center", marginBottom: "28px" }}>
			<Img
				src={LOGO_SRC}
				alt="Scholarship Hunt"
				width={52}
				style={{ display: "inline-block" }}
			/>
		</Section>

		<Text
			style={{
				margin: "0 0 12px",
				fontSize: "28px",
				fontWeight: "700",
				color: "#0f1c1c",
				letterSpacing: "-0.5px",
				lineHeight: "1.2",
				textAlign: "center",
			}}
		>
			Welcome, {name}!
		</Text>
		<Text
			style={{
				margin: "0 auto 36px",
				fontSize: "16px",
				color: "#3d5050",
				lineHeight: "1.65",
				maxWidth: "380px",
				textAlign: "center",
			}}
		>
			Your account is verified. Here&apos;s what you can do on Scholarship
			Hunt.
		</Text>

		{/* Feature cards */}
		<Section style={{ marginBottom: "36px" }}>
			{features.map((f, i) => (
				<Section
					key={f.title}
					style={{
						backgroundColor: "#f8fafa",
						borderRadius: "8px",
						padding: "16px 20px",
						marginBottom: i < features.length - 1 ? "8px" : "0",
						textAlign: "left",
					}}
				>
					<Row>
						<Column
							style={{
								width: "40px",
								verticalAlign: "top",
								paddingTop: "2px",
							}}
						>
							<Text style={{ margin: 0, fontSize: "22px", lineHeight: "1" }}>
								{f.emoji}
							</Text>
						</Column>
						<Column style={{ verticalAlign: "top" }}>
							<Text
								style={{
									margin: "0 0 3px",
									fontSize: "14px",
									fontWeight: "600",
									color: "#0f1c1c",
									lineHeight: "1.4",
								}}
							>
								{f.title}
							</Text>
							<Text
								style={{
									margin: 0,
									fontSize: "13px",
									color: "#6b7c7c",
									lineHeight: "1.55",
								}}
							>
								{f.description}
							</Text>
						</Column>
					</Row>
				</Section>
			))}
		</Section>

		<Section style={{ textAlign: "center", marginBottom: "32px" }}>
			<Button
				href="https://scholarshiphunt.com/home"
				style={{
					backgroundColor: "#059669",
					color: "#ffffff",
					borderRadius: "8px",
					padding: "14px 32px",
					fontSize: "15px",
					fontWeight: "600",
					textDecoration: "none",
					display: "inline-block",
					letterSpacing: "-0.1px",
				}}
			>
				Explore scholarships
			</Button>
		</Section>

		<Section style={{ borderTop: "1px solid #f0f4f4", paddingTop: "20px" }}>
			<Text
				style={{
					margin: 0,
					fontSize: "13px",
					color: "#94a3a3",
					textAlign: "center",
					lineHeight: "1.6",
				}}
			>
				Good luck on your scholarship journey. We&apos;re rooting for you.
				<br />— The Scholarship Hunt Team
			</Text>
		</Section>
	</EmailLayout>
);

WelcomeEmail.PreviewProps = { name: "Sarah Chen" } satisfies WelcomeEmailProps;

export default WelcomeEmail;
