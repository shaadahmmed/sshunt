import { Button, Link, Section, Text } from "react-email";
import { BadgeIcon } from "./_components/BadgeIcon";
import { EmailLayout } from "./_components/EmailLayout";
import { getIcons } from "./icons";

const statusConfig: Record<
	string,
	{ label: string; color: string; bg: string; icon: string }
> = {
	under_review: {
		label: "Under Review",
		color: "#2563eb",
		bg: "#eff6ff",
		icon: "search-magnifier",
	},
	accepted: {
		label: "Accepted",
		color: "#059669",
		bg: "#d1fae5",
		icon: "checkmark-circle",
	},
	rejected: {
		label: "Rejected",
		color: "#dc2626",
		bg: "#fee2e2",
		icon: "cancel",
	},
	waitlisted: {
		label: "Waitlisted",
		color: "#d97706",
		bg: "#fef3c7",
		icon: "clock",
	},
};

export interface ApplicationStatusEmailProps {
	studentName?: string;
	scholarshipTitle?: string;
	agencyName?: string;
	newStatus?: string;
	notes?: string | null;
	actionUrl?: string;
}

export const ApplicationStatusEmail = ({
	studentName = "Alex",
	scholarshipTitle = "Global Merit Scholarship",
	agencyName = "Education Foundation",
	newStatus = "accepted",
	notes = null,
	actionUrl = "https://scholarshiphunt.com/applications",
}: ApplicationStatusEmailProps) => {
	const config = statusConfig[newStatus] ?? {
		label: "Under Review",
		color: "#2563eb",
		bg: "#eff6ff",
		icon: "search-magnifier",
	};

	return (
		<EmailLayout preview={`Your application status: ${config.label}`}>
			<BadgeIcon
				src={getIcons("checkmark-badge-01", "business-finance", {
					size: "128x128",
				})}
				bg={config.bg}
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
				Application update
			</Text>
			<Text
				style={{
					margin: "0 auto 24px",
					fontSize: "16px",
					color: "#3d5050",
					lineHeight: "1.65",
					maxWidth: "380px",
					textAlign: "center",
				}}
			>
				Hi {studentName}, your application for{" "}
				<strong>{scholarshipTitle}</strong> from {agencyName} has been updated.
			</Text>

			<Section
				style={{
					margin: "0 auto 28px",
					background: config.bg,
					borderRadius: "8px",
					padding: "14px 24px",
					textAlign: "center",
					maxWidth: "340px",
				}}
			>
				<Text
					style={{
						margin: 0,
						fontSize: "13px",
						color: "#6b7c7c",
						letterSpacing: "0.05em",
						textTransform: "uppercase",
						fontWeight: "600",
					}}
				>
					New status
				</Text>
				<Text
					style={{
						margin: "4px 0 0",
						fontSize: "20px",
						fontWeight: "700",
						color: config.color,
						letterSpacing: "-0.3px",
					}}
				>
					{config.label}
				</Text>
			</Section>

			{notes && (
				<Section
					style={{
						margin: "0 auto 28px",
						border: "1px solid #e2eaea",
						borderRadius: "8px",
						padding: "16px 20px",
						maxWidth: "400px",
					}}
				>
					<Text
						style={{
							margin: "0 0 6px",
							fontSize: "12px",
							fontWeight: "600",
							color: "#6b7c7c",
							letterSpacing: "0.05em",
							textTransform: "uppercase",
						}}
					>
						Note from agency
					</Text>
					<Text
						style={{
							margin: 0,
							fontSize: "14px",
							color: "#3d5050",
							lineHeight: "1.6",
						}}
					>
						{notes}
					</Text>
				</Section>
			)}

			<Section style={{ textAlign: "center", marginBottom: "12px" }}>
				<Button
					href={actionUrl}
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
					View my applications
				</Button>
			</Section>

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
					Need help?{" "}
					<Link
						href="mailto:support@scholarshiphunt.com"
						style={{ color: "#059669", textDecoration: "underline" }}
					>
						Contact support
					</Link>
				</Text>
			</Section>
		</EmailLayout>
	);
};

ApplicationStatusEmail.PreviewProps = {
	studentName: "Sarah Chen",
	scholarshipTitle: "Global Merit Scholarship 2025",
	agencyName: "Education Foundation",
	newStatus: "accepted",
	notes: "Congratulations! Your academic record and personal statement stood out.",
	actionUrl: "https://scholarshiphunt.com/applications",
} satisfies ApplicationStatusEmailProps;

export default ApplicationStatusEmail;
