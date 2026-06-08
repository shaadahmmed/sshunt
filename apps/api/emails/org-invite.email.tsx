import { Button, Column, Link, Row, Section, Text } from "react-email";
import { BadgeIcon } from "./_components/BadgeIcon";
import { EmailLayout } from "./_components/EmailLayout";
import { getIcons } from "./icons";

const roleLabels: Record<string, string> = {
	owner: "Agency Admin",
	"agency-admin": "Agency Admin",
	admin: "Agency Admin",
	member: "Agency Moderator",
	"agency-moderator": "Agency Moderator",
};

const adminCapabilities = [
	"Post and manage scholarships",
	"Review and respond to student applications",
	"Invite and manage team members",
	"Edit agency profile and documents",
];

const moderatorCapabilities = [
	"Create and edit scholarship listings",
	"Review and update student applications",
];

export interface OrgInviteEmailProps {
	inviterName?: string;
	organizationName?: string;
	role?: string;
	inviteUrl?: string;
}

export const OrgInviteEmail = ({
	inviterName = "James Lee",
	organizationName = "Global Scholars Agency",
	role = "member",
	inviteUrl = "https://scholarshiphunt.com/accept-invitation/preview",
}: OrgInviteEmailProps) => {
	const roleLabel = roleLabels[role] ?? role;
	const isAdmin =
		role === "owner" || role === "agency-admin" || role === "admin";
	const capabilities = isAdmin ? adminCapabilities : moderatorCapabilities;

	return (
		<EmailLayout
			preview={`${inviterName} invited you to join ${organizationName} on Scholarship Hunt`}
		>
			<BadgeIcon
				src={getIcons("team-icon", "business-professional-services", {
					size: "128x128",
				})}
				bg={isAdmin ? "#d1fae5" : "#f0f5f5"}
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
				You&apos;re invited!
			</Text>
			<Text
				style={{
					margin: "0 auto 28px",
					fontSize: "16px",
					color: "#3d5050",
					lineHeight: "1.65",
					maxWidth: "400px",
					textAlign: "center",
				}}
			>
				<span style={{ color: "#0f1c1c", fontWeight: "600" }}>
					{inviterName}
				</span>{" "}
				has invited you to join{" "}
				<span style={{ color: "#0f1c1c", fontWeight: "600" }}>
					{organizationName}
				</span>{" "}
				as:
			</Text>

			{/* Role badge */}
			<Section style={{ textAlign: "center", marginBottom: "28px" }}>
				<Text
					style={{
						display: "inline-block",
						margin: 0,
						padding: "6px 16px",
						backgroundColor: isAdmin ? "#d1fae5" : "#f0f5f5",
						borderRadius: "100px",
						border: `1px solid ${isAdmin ? "#34d399" : "#e2e8e8"}`,
						fontSize: "13px",
						fontWeight: "600",
						color: isAdmin ? "#047857" : "#3d5050",
						letterSpacing: "0.01em",
					}}
				>
					{roleLabel}
				</Text>
			</Section>

			{/* Capabilities */}
			<Section
				style={{
					backgroundColor: isAdmin ? "#f0fdf8" : "#f8fafa",
					borderRadius: "8px",
					padding: "16px 20px",
					marginBottom: "32px",
					textAlign: "left",
				}}
			>
				<Text
					style={{
						margin: "0 0 10px",
						fontSize: "13px",
						fontWeight: "600",
						color: "#0f1c1c",
					}}
				>
					{isAdmin ? "As an Agency Admin you can:" : "As a Moderator you can:"}
				</Text>
				{capabilities.map((cap) => (
					<Row key={cap} style={{ marginBottom: "4px" }}>
						<Column style={{ width: "16px", verticalAlign: "top" }}>
							<Text
								style={{
									margin: 0,
									fontSize: "13px",
									color: isAdmin ? "#059669" : "#6b7c7c",
								}}
							>
								✓
							</Text>
						</Column>
						<Column>
							<Text
								style={{
									margin: 0,
									fontSize: "13px",
									color: "#3d5050",
									lineHeight: "1.5",
								}}
							>
								{cap}
							</Text>
						</Column>
					</Row>
				))}
			</Section>

			<Section style={{ textAlign: "center", marginBottom: "12px" }}>
				<Button
					href={inviteUrl}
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
					Accept invitation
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
					href={inviteUrl}
					style={{ color: "#059669", textDecoration: "underline" }}
				>
					Copy this link
				</Link>
			</Text>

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
					This invitation expires in{" "}
					<span style={{ color: "#6b7c7c", fontWeight: "600" }}>48 hours</span>
					. If you weren&apos;t expecting this, you can safely ignore it.
				</Text>
			</Section>
		</EmailLayout>
	);
};

OrgInviteEmail.PreviewProps = {
	inviterName: "James Lee",
	organizationName: "Global Scholars Agency",
	role: "member",
	inviteUrl: "https://scholarshiphunt.com/accept-invitation/preview",
} satisfies OrgInviteEmailProps;

export default OrgInviteEmail;
