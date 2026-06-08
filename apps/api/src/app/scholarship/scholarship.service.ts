import {
	and,
	asc,
	count,
	desc,
	eq,
	gte,
	ilike,
	isNull,
	or,
} from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import { agencies } from "@/db/schema/agency";
import { applications } from "@/db/schema/application";
import { organization } from "@/db/schema/auth";
import { scholarshipSteps, scholarships } from "@/db/schema/scholarship";
import type {
	BrowseScholarshipsQueryType,
	CreateScholarshipType,
	ListAgencyScholarshipsQueryType,
	UpdateScholarshipType,
} from "./scholarship.schema";

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function findOwned(agencyId: string, id: string) {
	const [scholarship] = await db
		.select()
		.from(scholarships)
		.where(
			and(
				eq(scholarships.id, id),
				eq(scholarships.agencyId, agencyId),
				isNull(scholarships.deletedAt),
			),
		);
	if (!scholarship) throw createHttpError(404, "Scholarship not found");
	return scholarship;
}

function validateStepOrder(steps: { stepOrder: number }[]) {
	const sorted = [...steps].sort((a, b) => a.stepOrder - b.stepOrder);
	for (const [i, step] of sorted.entries()) {
		if (step.stepOrder !== i + 1) {
			throw createHttpError(
				400,
				"Steps must have sequential stepOrder starting at 1 with no gaps",
			);
		}
	}
}

// ─── Agency scholarship CRUD ──────────────────────────────────────────────────

export async function createScholarship(
	agencyId: string,
	data: CreateScholarshipType,
) {
	const { steps, amount, minGpa, maxGpa, ...fields } = data;

	if (steps && steps.length > 0) validateStepOrder(steps);

	const result = await db
		.insert(scholarships)
		.values({
			...fields,
			agencyId,
			type: "internal",
			status: "draft",
			amount: amount?.toString(),
			minGpa: minGpa?.toString(),
			maxGpa: maxGpa?.toString(),
		})
		.returning();

	const scholarship = result[0];
	if (!scholarship) throw createHttpError(500, "Failed to create scholarship");

	let insertedSteps: (typeof scholarshipSteps.$inferSelect)[] = [];
	if (steps && steps.length > 0) {
		insertedSteps = await db
			.insert(scholarshipSteps)
			.values(steps.map((s) => ({ ...s, scholarshipId: scholarship.id })))
			.returning();
	}

	return { ...scholarship, steps: insertedSteps };
}

export async function listAgencyScholarships(
	agencyId: string,
	query: ListAgencyScholarshipsQueryType,
) {
	const { page, limit, status } = query;
	const offset = (page - 1) * limit;

	const conditions = and(
		eq(scholarships.agencyId, agencyId),
		isNull(scholarships.deletedAt),
		status ? eq(scholarships.status, status) : undefined,
	);

	const [data, totalResult] = await Promise.all([
		db
			.select()
			.from(scholarships)
			.where(conditions)
			.orderBy(desc(scholarships.createdAt))
			.limit(limit)
			.offset(offset),
		db.select({ total: count() }).from(scholarships).where(conditions),
	]);

	const total = totalResult[0]?.total ?? 0;
	return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
}

export async function getAgencyScholarship(agencyId: string, id: string) {
	const scholarship = await findOwned(agencyId, id);

	const steps = await db
		.select()
		.from(scholarshipSteps)
		.where(eq(scholarshipSteps.scholarshipId, id))
		.orderBy(asc(scholarshipSteps.stepOrder));

	return { ...scholarship, steps };
}

export async function updateScholarship(
	agencyId: string,
	id: string,
	data: UpdateScholarshipType,
) {
	const existing = await findOwned(agencyId, id);

	if (existing.status === "closed") {
		throw createHttpError(409, "Cannot update a closed scholarship");
	}

	const { steps, amount, minGpa, maxGpa, ...fields } = data;

	if (steps !== undefined) {
		// Block step changes if there are active applications
		const [activeApp] = await db
			.select({ id: applications.id })
			.from(applications)
			.where(
				and(
					eq(applications.scholarshipId, id),
					or(
						eq(applications.status, "pending"),
						eq(applications.status, "in_review"),
					),
				),
			)
			.limit(1);

		if (activeApp) {
			throw createHttpError(409, "Cannot change steps while applications are active");
		}

		if (steps.length > 0) validateStepOrder(steps);

		await db
			.delete(scholarshipSteps)
			.where(eq(scholarshipSteps.scholarshipId, id));

		if (steps.length > 0) {
			await db
				.insert(scholarshipSteps)
				.values(steps.map((s) => ({ ...s, scholarshipId: id })));
		}
	}

	const updatePayload: Record<string, unknown> = {
		...fields,
		updatedAt: new Date(),
	};
	if (amount !== undefined) updatePayload.amount = amount.toString();
	if (minGpa !== undefined) updatePayload.minGpa = minGpa.toString();
	if (maxGpa !== undefined) updatePayload.maxGpa = maxGpa.toString();

	const [updated] = await db
		.update(scholarships)
		.set(updatePayload)
		.where(and(eq(scholarships.id, id), eq(scholarships.agencyId, agencyId)))
		.returning();

	const updatedSteps = await db
		.select()
		.from(scholarshipSteps)
		.where(eq(scholarshipSteps.scholarshipId, id))
		.orderBy(asc(scholarshipSteps.stepOrder));

	return { ...updated, steps: updatedSteps };
}

export async function publishScholarship(agencyId: string, id: string) {
	const existing = await findOwned(agencyId, id);

	if (existing.status !== "draft") {
		throw createHttpError(409, "Only draft scholarships can be published");
	}

	const [firstStep] = await db
		.select({ id: scholarshipSteps.id })
		.from(scholarshipSteps)
		.where(eq(scholarshipSteps.scholarshipId, id))
		.limit(1);

	if (!firstStep) {
		throw createHttpError(400, "Scholarship must have at least one step before publishing");
	}

	const [updated] = await db
		.update(scholarships)
		.set({ status: "published", updatedAt: new Date() })
		.where(eq(scholarships.id, id))
		.returning();

	return updated;
}

export async function closeScholarship(agencyId: string, id: string) {
	const existing = await findOwned(agencyId, id);

	if (existing.status !== "published") {
		throw createHttpError(409, "Only published scholarships can be closed");
	}

	const [updated] = await db
		.update(scholarships)
		.set({ status: "closed", updatedAt: new Date() })
		.where(eq(scholarships.id, id))
		.returning();

	return updated;
}

export async function deleteScholarship(agencyId: string, id: string) {
	const existing = await findOwned(agencyId, id);

	if (existing.status === "published") {
		throw createHttpError(409, "Close the scholarship before deleting it");
	}

	const [activeApp] = await db
		.select({ id: applications.id })
		.from(applications)
		.where(
			and(
				eq(applications.scholarshipId, id),
				or(
					eq(applications.status, "pending"),
					eq(applications.status, "in_review"),
				),
			),
		)
		.limit(1);

	if (activeApp) {
		throw createHttpError(409, "Cannot delete a scholarship with active applications");
	}

	await db
		.update(scholarships)
		.set({ deletedAt: new Date() })
		.where(eq(scholarships.id, id));
}

// ─── Student browse ───────────────────────────────────────────────────────────

export async function listPublishedScholarships(
	query: BrowseScholarshipsQueryType,
) {
	const {
		page,
		limit,
		type,
		degreeLevel,
		fieldOfStudy,
		nationality,
		deadline,
		minAmount,
		search,
		sortBy,
		sortOrder,
	} = query;
	const offset = (page - 1) * limit;

	const typeCondition =
		type === "internal"
			? and(eq(scholarships.type, "internal"), eq(scholarships.status, "published"))
			: type === "external"
				? eq(scholarships.type, "external")
				: or(
						and(
							eq(scholarships.type, "internal"),
							eq(scholarships.status, "published"),
						),
						eq(scholarships.type, "external"),
					);

	const conditions = and(
		typeCondition,
		isNull(scholarships.deletedAt),
		degreeLevel ? ilike(scholarships.degreeLevel, `%${degreeLevel}%`) : undefined,
		fieldOfStudy ? ilike(scholarships.fieldOfStudy, `%${fieldOfStudy}%`) : undefined,
		nationality ? ilike(scholarships.nationality, `%${nationality}%`) : undefined,
		deadline ? gte(scholarships.deadline, deadline) : undefined,
		minAmount
			? gte(scholarships.amount, minAmount.toString())
			: undefined,
		search
			? or(
					ilike(scholarships.title, `%${search}%`),
					ilike(scholarships.description, `%${search}%`),
				)
			: undefined,
	);

	const orderCol =
		sortBy === "deadline"
			? scholarships.deadline
			: sortBy === "amount"
				? scholarships.amount
				: scholarships.createdAt;

	const orderFn = sortOrder === "asc" ? asc : desc;

	const [data, totalResult] = await Promise.all([
		db
			.select({
				id: scholarships.id,
				title: scholarships.title,
				type: scholarships.type,
				status: scholarships.status,
				coverImageUrl: scholarships.coverImageUrl,
				amount: scholarships.amount,
				currency: scholarships.currency,
				deadline: scholarships.deadline,
				degreeLevel: scholarships.degreeLevel,
				fieldOfStudy: scholarships.fieldOfStudy,
				nationality: scholarships.nationality,
				gender: scholarships.gender,
				minGpa: scholarships.minGpa,
				financialNeed: scholarships.financialNeed,
				sourceUrl: scholarships.sourceUrl,
				createdAt: scholarships.createdAt,
				agency: {
					id: agencies.id,
					name: organization.name,
					logoUrl: agencies.logoUrl,
				},
			})
			.from(scholarships)
			.leftJoin(agencies, eq(agencies.id, scholarships.agencyId))
			.leftJoin(organization, eq(organization.id, agencies.orgId))
			.where(conditions)
			.orderBy(orderFn(orderCol))
			.limit(limit)
			.offset(offset),
		db.select({ total: count() }).from(scholarships).where(conditions),
	]);

	const total = totalResult[0]?.total ?? 0;
	return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
}

export async function getPublishedScholarship(id: string) {
	const [scholarship] = await db
		.select({
			id: scholarships.id,
			title: scholarships.title,
			description: scholarships.description,
			type: scholarships.type,
			status: scholarships.status,
			coverImageUrl: scholarships.coverImageUrl,
			amount: scholarships.amount,
			currency: scholarships.currency,
			deadline: scholarships.deadline,
			sourceUrl: scholarships.sourceUrl,
			minGpa: scholarships.minGpa,
			maxGpa: scholarships.maxGpa,
			minAge: scholarships.minAge,
			maxAge: scholarships.maxAge,
			degreeLevel: scholarships.degreeLevel,
			fieldOfStudy: scholarships.fieldOfStudy,
			nationality: scholarships.nationality,
			gender: scholarships.gender,
			financialNeed: scholarships.financialNeed,
			createdAt: scholarships.createdAt,
			updatedAt: scholarships.updatedAt,
			agency: {
				id: agencies.id,
				name: organization.name,
				logoUrl: agencies.logoUrl,
			},
		})
		.from(scholarships)
		.leftJoin(agencies, eq(agencies.id, scholarships.agencyId))
		.leftJoin(organization, eq(organization.id, agencies.orgId))
		.where(and(eq(scholarships.id, id), isNull(scholarships.deletedAt)));

	if (!scholarship) throw createHttpError(404, "Scholarship not found");

	if (scholarship.type === "internal" && scholarship.status !== "published") {
		throw createHttpError(403, "This scholarship is not publicly available");
	}

	const steps =
		scholarship.type === "internal"
			? await db
					.select()
					.from(scholarshipSteps)
					.where(eq(scholarshipSteps.scholarshipId, id))
					.orderBy(asc(scholarshipSteps.stepOrder))
			: [];

	return { ...scholarship, steps };
}

// Needed by recommendations module
export async function getAllPublishedScholarships() {
	return db
		.select()
		.from(scholarships)
		.where(
			and(
				eq(scholarships.type, "internal"),
				eq(scholarships.status, "published"),
				isNull(scholarships.deletedAt),
			),
		);
}

export { scholarships as scholarshipsTable };
