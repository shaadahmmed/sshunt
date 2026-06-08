import type { ReactElement } from "react";
import { createElement } from "react";
import type { ConnectionOptions } from "bullmq";
import { Worker } from "bullmq";
import type { AgencyStatusEmailProps } from "../../emails/agency-status.email";
import { AgencyStatusEmail } from "../../emails/agency-status.email";
import type { OrgInviteEmailProps } from "../../emails/org-invite.email";
import { OrgInviteEmail } from "../../emails/org-invite.email";
import type { ResetPasswordEmailProps } from "../../emails/reset-password.email";
import { ResetPasswordEmail } from "../../emails/reset-password.email";
import type { VerificationEmailProps } from "../../emails/verification.email";
import { VerificationEmail } from "../../emails/verification.email";
import type { WelcomeEmailProps } from "../../emails/welcome.email";
import { WelcomeEmail } from "../../emails/welcome.email";
import { sendEmail } from "@/lib/email";
import type { EmailJobData } from "@/lib/queues/email.queue";
import { redis } from "@/lib/redis";

function buildEmail(
	template: string,
	data: Record<string, unknown>,
): { element: ReactElement; subject: string } {
	switch (template) {
		case "verification":
			return {
				element: createElement(
					VerificationEmail,
					data as VerificationEmailProps,
				),
				subject: "Confirm your email address",
			};
		case "reset-password":
			return {
				element: createElement(
					ResetPasswordEmail,
					data as ResetPasswordEmailProps,
				),
				subject: "Reset your Scholarship Hunt password",
			};
		case "welcome":
			return {
				element: createElement(WelcomeEmail, data as WelcomeEmailProps),
				subject: "Welcome to Scholarship Hunt",
			};
		case "org-invite": {
			const orgName =
				typeof data["organizationName"] === "string"
					? data["organizationName"]
					: "an agency";
			return {
				element: createElement(OrgInviteEmail, data as OrgInviteEmailProps),
				subject: `You've been invited to join ${orgName} on Scholarship Hunt`,
			};
		}
		case "agency-status": {
			const approved = data.status === "approved";
			const name =
				typeof data.organizationName === "string"
					? data.organizationName
					: "your agency";
			return {
				element: createElement(AgencyStatusEmail, data as AgencyStatusEmailProps),
				subject: approved
					? `Your agency ${name} is now verified on Scholarship Hunt`
					: "Your agency application was not approved",
			};
		}
		default:
			throw new Error(`Unknown email template: "${template}"`);
	}
}

export const emailWorker = new Worker<EmailJobData>(
	"email",
	async (job) => {
		const { to, template, data } = job.data;
		const { element, subject } = buildEmail(template, data);
		await sendEmail(to, subject, element);
	},
	{
		connection: redis as unknown as ConnectionOptions,
		concurrency: 5,
	},
);

emailWorker.on("failed", (job, err) => {
	console.error(
		`[email-worker] job ${job?.id} (${job?.data.template}) failed:`,
		err.message,
	);
});
