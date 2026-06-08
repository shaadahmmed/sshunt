import { createId } from "@paralleldrive/cuid2";
import { eq, sql } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import { agencies } from "@/db/schema/agency";
import { member, organization, user } from "@/db/schema/auth";
import type { AgencyDetailsType, AgencyInfoType } from "./agency-onboarding.schema";

export async function getAgencyOnboardingStatus(userId: string) {
	const [row] = await db
		.select({ onboarding: user.onboarding, currentStep: user.currentStep })
		.from(user)
		.where(eq(user.id, userId));
	return row;
}

export async function saveAgencyInfo(userId: string, data: AgencyInfoType) {
	// derive a unique slug from the agency name
	const baseSlug = data.agencyName
		.toLowerCase()
		.replace(/\s+/g, "-")
		.replace(/[^a-z0-9-]/g, "");
	const slug = `${baseSlug}-${createId().slice(0, 6)}`;

	await db.transaction(async (tx) => {
		// create the better-auth organization row
		const orgId = createId();
		await tx.insert(organization).values({
			id: orgId,
			name: data.agencyName,
			slug,
		});

		// make the user the owner of this org
		await tx.insert(member).values({
			id: createId(),
			organizationId: orgId,
			userId,
			role: "owner",
		});

		// create the agencies row (upsert on orgId in case this was called twice)
		await tx
			.insert(agencies)
			.values({
				orgId,
				description: data.agencyDescription,
				websiteUrl: data.agencyWebsite && data.agencyWebsite !== "" ? data.agencyWebsite : null,
				phone: data.agencyPhone,
				address: data.agencyAddress,
				registrationNumber: data.agencyRegistrationNumber,
				contactPersonName: data.contactPersonName,
				contactPersonPosition: data.contactPersonPosition,
				agencyType: data.agencyType ?? null,
				foundedYear: data.foundedYear ?? null,
			})
			.onConflictDoUpdate({
				target: agencies.orgId,
				set: {
					description: data.agencyDescription,
					websiteUrl: data.agencyWebsite && data.agencyWebsite !== "" ? data.agencyWebsite : null,
					phone: data.agencyPhone,
					address: data.agencyAddress,
					registrationNumber: data.agencyRegistrationNumber,
					contactPersonName: data.contactPersonName,
					contactPersonPosition: data.contactPersonPosition,
					agencyType: data.agencyType ?? null,
					foundedYear: data.foundedYear ?? null,
					updatedAt: new Date(),
				},
			});
	});

	await advanceStep(userId, 1);
}

export async function saveAgencyDetails(userId: string, data: AgencyDetailsType) {
	// find the agency linked to this user's org membership
	const [membership] = await db
		.select({ organizationId: member.organizationId })
		.from(member)
		.where(eq(member.userId, userId))
		.limit(1);

	if (!membership) {
		throw createHttpError(400, "Complete agency info step first");
	}

	await db
		.update(agencies)
		.set({
			bio: data.bio ?? null,
			licenseNumber: data.licenseNumber ?? null,
			updatedAt: new Date(),
		})
		.where(eq(agencies.orgId, membership.organizationId));

	await advanceStep(userId, 2);
}

export async function completeAgencyOnboarding(userId: string) {
	await db.update(user).set({ onboarding: false }).where(eq(user.id, userId));
}

async function advanceStep(userId: string, toStep: number) {
	await db
		.update(user)
		.set({ currentStep: sql`GREATEST(${user.currentStep}, ${toStep})` })
		.where(eq(user.id, userId));
}
