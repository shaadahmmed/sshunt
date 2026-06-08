import { Button, Link, Section, Text } from "react-email";
import { BadgeIcon } from "./_components/BadgeIcon";
import { EmailLayout } from "./_components/EmailLayout";
import { getIcons } from "./icons";

export interface VerificationEmailProps {
	name?: string;
	verificationUrl?: string;
	expiresInMinutes?: number;
}

export const VerificationEmail = ({
	name = "Alex",
	verificationUrl = "https://scholarshiphunt.com/auth/verify?token=preview",
	expiresInMinutes = 15,
}: VerificationEmailProps) => (
	<EmailLayout
		preview={`Verify your email address — link expires in ${expiresInMinutes} min`}
	>
		<BadgeIcon
			src={getIcons("email-received-icon", "communication-chat-call", {
				size: "128x128",
			})}
			bg="#d1fae5"
		/>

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
			Confirm your email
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
			Hi {name}, thanks for joining Scholarship Hunt. Click below to verify
			your email and activate your account.
		</Text>

		<Section style={{ textAlign: "center", marginBottom: "12px" }}>
			<Button
				href={verificationUrl}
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
				Verify email address
			</Button>
		</Section>

		<Text
			style={{
				margin: "0 0 40px",
				fontSize: "12px",
				color: "#94a3a3",
				textAlign: "center",
			}}
		>
			Button not working?{" "}
			<Link
				href={verificationUrl}
				style={{ color: "#059669", textDecoration: "underline" }}
			>
				Copy this link
			</Link>
		</Text>

		<Section style={{ borderTop: "1px solid #f0f4f4", paddingTop: "24px" }}>
			<Text
				style={{
					margin: 0,
					fontSize: "13px",
					color: "#94a3a3",
					textAlign: "center",
					lineHeight: "1.6",
				}}
			>
				This link expires in{" "}
				<span style={{ color: "#6b7c7c", fontWeight: "600" }}>
					{expiresInMinutes} minutes
				</span>
				. If you didn&apos;t create this account, ignore this email.
			</Text>
		</Section>
	</EmailLayout>
);

VerificationEmail.PreviewProps = {
	name: "Sarah Chen",
	verificationUrl: "https://scholarshiphunt.com/auth/verify?token=preview",
	expiresInMinutes: 15,
} satisfies VerificationEmailProps;

export default VerificationEmail;
