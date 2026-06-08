import { and, eq } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import { invitation, member, organization, user } from "@/db/schema/auth";
import { env } from "@/env";
import { emailQueue } from "@/lib/queues/email.queue";
import type { InviteMemberInput } from "./team.schema";

async function requireMembership(userId: string) {
	const [m] = await db
		.select({
			organizationId: member.organizationId,
			orgName: organization.name,
			userName: user.name,
		})
		.from(member)
		.innerJoin(organization, eq(organization.id, member.organizationId))
		.innerJoin(user, eq(user.id, member.userId))
		.where(eq(member.userId, userId))
		.limit(1);
	if (!m) throw createHttpError(403, "No agency membership found");
	return m;
}

export async function inviteMember(userId: string, data: InviteMemberInput) {
	const membership = await requireMembership(userId);

	const [existing] = await db
		.select({ id: invitation.id })
		.from(invitation)
		.where(
			and(
				eq(invitation.organizationId, membership.organizationId),
				eq(invitation.email, data.email),
				eq(invitation.status, "pending"),
			),
		);
	if (existing)
		throw createHttpError(409, "A pending invitation already exists for this email");

	const id = crypto.randomUUID();
	const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

	const [inserted] = await db
		.insert(invitation)
		.values({
			id,
			organizationId: membership.organizationId,
			email: data.email,
			role: data.role,
			status: "pending",
			expiresAt,
			inviterId: userId,
		})
		.returning();

	await emailQueue.add("org-invite", {
		to: data.email,
		template: "org-invite",
		data: {
			inviteUrl: `${env.BETTER_AUTH_URL}/accept-invitation/${id}`,
			inviterName: membership.userName,
			organizationName: membership.orgName,
			role: data.role,
		},
	});

	return inserted;
}

export async function listInvitations(userId: string) {
	const [m] = await db
		.select({ organizationId: member.organizationId })
		.from(member)
		.where(eq(member.userId, userId))
		.limit(1);
	if (!m) throw createHttpError(403, "No agency membership found");

	return db
		.select()
		.from(invitation)
		.where(
			and(
				eq(invitation.organizationId, m.organizationId),
				eq(invitation.status, "pending"),
			),
		);
}

export async function revokeInvitation(userId: string, invitationId: string) {
	const [m] = await db
		.select({ organizationId: member.organizationId })
		.from(member)
		.where(eq(member.userId, userId))
		.limit(1);
	if (!m) throw createHttpError(403, "No agency membership found");

	const [existing] = await db
		.select({ id: invitation.id, organizationId: invitation.organizationId })
		.from(invitation)
		.where(eq(invitation.id, invitationId));
	if (!existing) throw createHttpError(404, "Invitation not found");
	if (existing.organizationId !== m.organizationId)
		throw createHttpError(403, "Not authorized to revoke this invitation");

	await db.delete(invitation).where(eq(invitation.id, invitationId));
}

export async function listMembers(userId: string) {
	const [m] = await db
		.select({ organizationId: member.organizationId })
		.from(member)
		.where(eq(member.userId, userId))
		.limit(1);
	if (!m) throw createHttpError(403, "No agency membership found");

	return db
		.select({
			memberId: member.id,
			role: member.role,
			joinedAt: member.createdAt,
			userId: user.id,
			name: user.name,
			email: user.email,
		})
		.from(member)
		.innerJoin(user, eq(user.id, member.userId))
		.where(eq(member.organizationId, m.organizationId));
}

export async function removeMember(userId: string, targetMemberId: string) {
	const [m] = await db
		.select({ organizationId: member.organizationId })
		.from(member)
		.where(eq(member.userId, userId))
		.limit(1);
	if (!m) throw createHttpError(403, "No agency membership found");

	const [target] = await db
		.select({ id: member.id, organizationId: member.organizationId, role: member.role })
		.from(member)
		.where(eq(member.id, targetMemberId));
	if (!target) throw createHttpError(404, "Member not found");
	if (target.organizationId !== m.organizationId)
		throw createHttpError(403, "Not authorized to remove this member");
	if (target.role === "owner")
		throw createHttpError(400, "Cannot remove the organization owner");

	await db.delete(member).where(eq(member.id, targetMemberId));
}
