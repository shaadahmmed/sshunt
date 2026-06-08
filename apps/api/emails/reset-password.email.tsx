import { Button, Link, Section, Text } from "react-email";
import { BadgeIcon } from "./_components/BadgeIcon";
import { EmailLayout } from "./_components/EmailLayout";
import { getIcons } from "./icons";

export interface ResetPasswordEmailProps {
	name?: string;
	resetUrl?: string;
	expiresInMinutes?: number;
}

export const ResetPasswordEmail = ({
	name = "Alex",
	resetUrl = "https://scholarshiphunt.com/auth/reset-password?token=preview",
	expiresInMinutes = 15,
}: ResetPasswordEmailProps) => (
	<EmailLayout
		preview={`Reset your Scholarship Hunt password — link expires in ${expiresInMinutes} min`}
	>
		<BadgeIcon
			src={getIcons("password-icon", "user-interface", { size: "128x128" })}
			bg="#fef3c7"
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
			Reset your password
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
			Hi {name}, we received a request to reset your password. Click below to
			choose a new one.
		</Text>

		<Section style={{ textAlign: "center", marginBottom: "12px" }}>
			<Button
				href={resetUrl}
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
				Reset password
			</Button>
		</Section>

		<Text
			style={{
				margin: "0 0 32px",
				fontSize: "12px",
				color: "#94a3a3",
				textAlign: "center",
			}}
		>
			Button not working?{" "}
			<Link
				href={resetUrl}
				style={{ color: "#059669", textDecoration: "underline" }}
			>
				Copy this link
			</Link>
		</Text>

		{/* Warning box */}
		<Section
			style={{
				backgroundColor: "#fef3c7",
				borderRadius: "8px",
				borderLeft: "3px solid #fbbf24",
				padding: "16px 20px",
				textAlign: "left",
			}}
		>
			<Text
				style={{
					margin: "0 0 4px",
					fontSize: "13px",
					fontWeight: "600",
					color: "#0f1c1c",
					lineHeight: "1.4",
				}}
			>
				Didn&apos;t request this?
			</Text>
			<Text
				style={{
					margin: 0,
					fontSize: "13px",
					color: "#6b7c7c",
					lineHeight: "1.6",
				}}
			>
				This link expires in{" "}
				<span style={{ fontWeight: "600", color: "#3d5050" }}>
					{expiresInMinutes} minutes
				</span>
				. If you didn&apos;t request a password reset, your account is safe —
				simply ignore this email.
			</Text>
		</Section>
	</EmailLayout>
);

ResetPasswordEmail.PreviewProps = {
	name: "Sarah Chen",
	resetUrl: "https://scholarshiphunt.com/auth/reset-password?token=preview",
	expiresInMinutes: 15,
} satisfies ResetPasswordEmailProps;

export default ResetPasswordEmail;
