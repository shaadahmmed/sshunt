import { and, desc, eq, sql } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import { agencies } from "@/db/schema/agency";
import { member, organization, user } from "@/db/schema/auth";
import { env } from "@/env";
import { emailQueue } from "@/lib/queues/email.queue";
import { notificationQueue } from "@/lib/queues/notification.queue";
import type { UpdateAgencyProfileType } from "./agency.schema";

export async function listPendingAgencies(page: number, limit: number) {
	const offset = (page - 1) * limit;

	const [rows, [countRow]] = await Promise.all([
		db
			.select({
				id: agencies.id,
				orgId: agencies.orgId,
				orgName: organization.name,
				orgSlug: organization.slug,
				description: agencies.description,
				phone: agencies.phone,
				agencyType: agencies.agencyType,
				status: agencies.status,
				createdAt: agencies.createdAt,
				ownerId: user.id,
				ownerName: user.name,
				ownerEmail: user.email,
			})
			.from(agencies)
			.innerJoin(organization, eq(organization.id, agencies.orgId))
			.innerJoin(
				member,
				and(
					eq(member.organizationId, agencies.orgId),
					eq(member.role, "owner"),
				),
			)
			.innerJoin(user, eq(user.id, member.userId))
			.where(eq(agencies.status, "pending"))
			.orderBy(desc(agencies.createdAt))
			.limit(limit)
			.offset(offset),
		db
			.select({ total: sql<number>`count(*)::int` })
			.from(agencies)
			.where(eq(agencies.status, "pending")),
	]);

	return { rows, total: countRow?.total ?? 0 };
}

export async function getAgencyById(agencyId: string) {
	const [agency] = await db
		.select({
			id: agencies.id,
			orgId: agencies.orgId,
			orgName: organization.name,
			orgSlug: organization.slug,
			description: agencies.description,
			websiteUrl: agencies.websiteUrl,
			logoUrl: agencies.logoUrl,
			phone: agencies.phone,
			address: agencies.address,
			registrationNumber: agencies.registrationNumber,
			contactPersonName: agencies.contactPersonName,
			contactPersonPosition: agencies.contactPersonPosition,
			agencyType: agencies.agencyType,
			foundedYear: agencies.foundedYear,
			bio: agencies.bio,
			licenseNumber: agencies.licenseNumber,
			status: agencies.status,
			rejectionReason: agencies.rejectionReason,
			approvedAt: agencies.approvedAt,
			createdAt: agencies.createdAt,
			ownerId: user.id,
			ownerName: user.name,
			ownerEmail: user.email,
		})
		.from(agencies)
		.innerJoin(organization, eq(organization.id, agencies.orgId))
		.innerJoin(
			member,
			and(eq(member.organizationId, agencies.orgId), eq(member.role, "owner")),
		)
		.innerJoin(user, eq(user.id, member.userId))
		.where(eq(agencies.id, agencyId));

	if (!agency) throw createHttpError(404, "Agency not found");
	return agency;
}

export async function approveAgency(agencyId: string) {
	const [existing] = await db
		.select({ id: agencies.id, status: agencies.status })
		.from(agencies)
		.where(eq(agencies.id, agencyId));

	if (!existing) throw createHttpError(404, "Agency not found");
	if (existing.status !== "pending")
		throw createHttpError(400, `Agency is already ${existing.status}`);

	await db
		.update(agencies)
		.set({ status: "approved", approvedAt: new Date(), rejectionReason: null })
		.where(eq(agencies.id, agencyId));

	const agency = await getAgencyById(agencyId);

	await Promise.all([
		notificationQueue.add("agency-approved", {
			userId: agency.ownerId,
			type: "agency_approved",
			title: "Agency Approved",
			body: `Your agency ${agency.orgName} has been verified and is now active.`,
			metadata: { agencyId: agency.id, orgName: agency.orgName },
		}),
		emailQueue.add("agency-status", {
			to: agency.ownerEmail,
			template: "agency-status",
			data: {
				ownerName: agency.ownerName,
				organizationName: agency.orgName,
				status: "approved",
				rejectionReason: null,
				dashboardUrl: `${env.BETTER_AUTH_URL}/agency/dashboard`,
			},
		}),
	]);

	return agency;
}

export async function getAgencyProfile(userId: string) {
	const [row] = await db
		.select({
			id: user.id,
			name: user.name,
			email: user.email,
			image: user.image,
			agencyName: organization.name,
			agencyDescription: agencies.description,
			agencyPhone: agencies.phone,
			agencyAddress: agencies.address,
			agencyWebsite: agencies.websiteUrl,
			contactPersonName: agencies.contactPersonName,
			contactPersonPosition: agencies.contactPersonPosition,
			agencyRegistrationNumber: agencies.registrationNumber,
			bio: agencies.bio,
			foundedYear: agencies.foundedYear,
			licenseNumber: agencies.licenseNumber,
			agencyType: agencies.agencyType,
			status: agencies.status,
		})
		.from(user)
		.innerJoin(member, eq(member.userId, user.id))
		.innerJoin(organization, eq(organization.id, member.organizationId))
		.innerJoin(agencies, eq(agencies.orgId, organization.id))
		.where(eq(user.id, userId));

	if (!row) throw createHttpError(404, "Agency profile not found");
	return row;
}

export async function updateAgencyProfile(
	userId: string,
	data: UpdateAgencyProfileType,
) {
	const [membership] = await db
		.select({ organizationId: member.organizationId })
		.from(member)
		.where(and(eq(member.userId, userId), eq(member.role, "owner")))
		.limit(1);

	if (!membership) throw createHttpError(403, "Only agency owners can update the profile");

	const { agencyName, ...rest } = data;

	await db.transaction(async (tx) => {
		if (agencyName !== undefined) {
			await tx
				.update(organization)
				.set({ name: agencyName })
				.where(eq(organization.id, membership.organizationId));
		}

		const agencySet: Record<string, unknown> = {};
		if (rest.agencyDescription !== undefined) agencySet.description = rest.agencyDescription;
		if (rest.agencyPhone !== undefined) agencySet.phone = rest.agencyPhone;
		if (rest.agencyAddress !== undefined) agencySet.address = rest.agencyAddress;
		if (rest.agencyWebsite !== undefined) agencySet.websiteUrl = rest.agencyWebsite;
		if (rest.contactPersonName !== undefined) agencySet.contactPersonName = rest.contactPersonName;
		if (rest.contactPersonPosition !== undefined) agencySet.contactPersonPosition = rest.contactPersonPosition;
		if (rest.agencyRegistrationNumber !== undefined) agencySet.registrationNumber = rest.agencyRegistrationNumber;
		if (rest.bio !== undefined) agencySet.bio = rest.bio;
		if (rest.foundedYear !== undefined) agencySet.foundedYear = rest.foundedYear;
		if (rest.licenseNumber !== undefined) agencySet.licenseNumber = rest.licenseNumber;
		if (rest.agencyType !== undefined) agencySet.agencyType = rest.agencyType;

		if (Object.keys(agencySet).length > 0) {
			agencySet.updatedAt = new Date();
			await tx
				.update(agencies)
				.set(agencySet)
				.where(eq(agencies.orgId, membership.organizationId));
		}
	});

	return getAgencyProfile(userId);
}

export async function rejectAgency(agencyId: string, reason: string) {
	const [existing] = await db
		.select({ id: agencies.id, status: agencies.status })
		.from(agencies)
		.where(eq(agencies.id, agencyId));

	if (!existing) throw createHttpError(404, "Agency not found");
	if (existing.status !== "pending")
		throw createHttpError(400, `Agency is already ${existing.status}`);

	await db
		.update(agencies)
		.set({ status: "rejected", rejectionReason: reason })
		.where(eq(agencies.id, agencyId));

	const agency = await getAgencyById(agencyId);

	await Promise.all([
		notificationQueue.add("agency-rejected", {
			userId: agency.ownerId,
			type: "agency_rejected",
			title: "Agency Not Approved",
			body: `Your agency ${agency.orgName} was not approved. Reason: ${reason}`,
			metadata: { agencyId: agency.id, orgName: agency.orgName, reason },
		}),
		emailQueue.add("agency-status", {
			to: agency.ownerEmail,
			template: "agency-status",
			data: {
				ownerName: agency.ownerName,
				organizationName: agency.orgName,
				status: "rejected",
				rejectionReason: reason,
				dashboardUrl: `${env.BETTER_AUTH_URL}/agency/dashboard`,
			},
		}),
	]);

	return agency;
}
