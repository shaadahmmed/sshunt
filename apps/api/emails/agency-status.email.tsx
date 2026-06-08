import { Button, Link, Section, Text } from "react-email";
import { BadgeIcon } from "./_components/BadgeIcon";
import { EmailLayout } from "./_components/EmailLayout";
import { getIcons } from "./icons";

export interface AgencyStatusEmailProps {
	ownerName?: string;
	organizationName?: string;
	status?: "approved" | "rejected";
	rejectionReason?: string | null;
	dashboardUrl?: string;
}

export const AgencyStatusEmail = ({
	ownerName = "Alex",
	organizationName = "Education Foundation",
	status = "approved",
	rejectionReason = null,
	dashboardUrl = "https://scholarshiphunt.com/agency/dashboard",
}: AgencyStatusEmailProps) => {
	const approved = status === "approved";

	return (
		<EmailLayout
			preview={
				approved
					? `Your agency ${organizationName} is now verified!`
					: `Your agency application was not approved`
			}
		>
			<BadgeIcon
				src={getIcons(
					approved ? "checkmark-badge-01" : "cancel",
					approved ? "business-finance" : "signs-symbols",
					{ size: "128x128" },
				)}
				bg={approved ? "#d1fae5" : "#fee2e2"}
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
				{approved ? "Agency approved!" : "Application not approved"}
			</Text>

			<Text
				style={{
					margin: "0 auto 24px",
					fontSize: "16px",
					color: "#3d5050",
					lineHeight: "1.65",
					maxWidth: "400px",
					textAlign: "center",
				}}
			>
				Hi {ownerName},{" "}
				{approved ? "your agency " : "unfortunately your agency "}
				<strong>{organizationName}</strong>
				{approved
					? " has been verified and is now active on Scholarship Hunt."
					: " was not approved at this time."}
			</Text>

			<Section
				style={{
					margin: "0 auto 28px",
					background: approved ? "#d1fae5" : "#fee2e2",
					borderRadius: "8px",
					padding: "14px 24px",
					textAlign: "center",
					maxWidth: "340px",
				}}
			>
				<Text
					style={{
						margin: 0,
						fontSize: "20px",
						fontWeight: "700",
						color: approved ? "#059669" : "#dc2626",
						letterSpacing: "-0.3px",
					}}
				>
					{approved ? "Verified & Active" : "Not Approved"}
				</Text>
			</Section>

			{!approved && rejectionReason && (
				<Section
					style={{
						margin: "0 auto 28px",
						border: "1px solid #fecaca",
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
						Reason
					</Text>
					<Text
						style={{
							margin: 0,
							fontSize: "14px",
							color: "#3d5050",
							lineHeight: "1.6",
						}}
					>
						{rejectionReason}
					</Text>
				</Section>
			)}

			{approved && (
				<Section style={{ textAlign: "center", marginBottom: "12px" }}>
					<Button
						href={dashboardUrl}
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
						Go to dashboard
					</Button>
				</Section>
			)}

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
					Questions?{" "}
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

AgencyStatusEmail.PreviewProps = {
	ownerName: "Sarah",
	organizationName: "Global Scholars Agency",
	status: "approved",
	rejectionReason: null,
	dashboardUrl: "https://scholarshiphunt.com/agency/dashboard",
} satisfies AgencyStatusEmailProps;

export default AgencyStatusEmail;
