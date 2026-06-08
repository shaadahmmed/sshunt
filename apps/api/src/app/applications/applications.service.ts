import { and, asc, count, desc, eq, isNull } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import {
	applicationDocuments,
	applicationStepProgress,
	applications,
} from "@/db/schema/application";
import { scholarshipSteps, scholarships } from "@/db/schema/scholarship";
import { agencies } from "@/db/schema/agency";
import { member, user } from "@/db/schema/auth";
import { notificationQueue } from "@/lib/queues/notification.queue";
import type { ListMyApplicationsQueryType } from "./applications.schema";

export async function applyToScholarship(userId: string, scholarshipId: string) {
	const [scholarship] = await db
		.select({ id: scholarships.id })
		.from(scholarships)
		.where(
			and(
				eq(scholarships.id, scholarshipId),
				eq(scholarships.type, "internal"),
				eq(scholarships.status, "published"),
				isNull(scholarships.deletedAt),
			),
		);

	if (!scholarship)
		throw createHttpError(400, "Scholarship not found or not accepting applications");

	const [existing] = await db
		.select({ id: applications.id })
		.from(applications)
		.where(
			and(
				eq(applications.scholarshipId, scholarshipId),
				eq(applications.userId, userId),
				isNull(applications.deletedAt),
			),
		);

	if (existing) throw createHttpError(409, "You have already applied to this scholarship");

	const steps = await db
		.select()
		.from(scholarshipSteps)
		.where(eq(scholarshipSteps.scholarshipId, scholarshipId))
		.orderBy(asc(scholarshipSteps.stepOrder));

	if (steps.length === 0)
		throw createHttpError(409, "This scholarship is not accepting applications yet");

	const [application] = await db
		.insert(applications)
		.values({ scholarshipId, userId, status: "pending", currentStepOrder: 1 })
		.returning();

	if (!application) throw createHttpError(500, "Failed to create application");

	const progress = await db
		.insert(applicationStepProgress)
		.values(
			steps.map((s) => ({
				applicationId: application.id,
				stepId: s.id,
				stepOrder: s.stepOrder,
				status: "pending" as const,
			})),
		)
		.returning();

	return {
		...application,
		steps: progress.map((sp, i) => ({
			stepId: sp.stepId,
			stepOrder: sp.stepOrder,
			title: steps[i]!.title,
			status: sp.status,
			requiresDocument: steps[i]!.requiresDocument,
		})),
	};
}

export async function getMyApplications(userId: string, query: ListMyApplicationsQueryType) {
	const { page, limit, status } = query;
	const offset = (page - 1) * limit;

	const conditions = and(
		eq(applications.userId, userId),
		isNull(applications.deletedAt),
		status ? eq(applications.status, status) : undefined,
	);

	const [data, totalResult] = await Promise.all([
		db
			.select({
				id: applications.id,
				status: applications.status,
				currentStepOrder: applications.currentStepOrder,
				createdAt: applications.createdAt,
				scholarship: {
					id: scholarships.id,
					title: scholarships.title,
					coverImageUrl: scholarships.coverImageUrl,
					deadline: scholarships.deadline,
				},
			})
			.from(applications)
			.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
			.where(conditions)
			.orderBy(desc(applications.createdAt))
			.limit(limit)
			.offset(offset),
		db.select({ total: count() }).from(applications).where(conditions),
	]);

	const total = totalResult[0]?.total ?? 0;
	return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
}

export async function getMyApplication(userId: string, applicationId: string) {
	const [application] = await db
		.select({
			id: applications.id,
			status: applications.status,
			currentStepOrder: applications.currentStepOrder,
			rejectionReason: applications.rejectionReason,
			rejectedAtStep: applications.rejectedAtStep,
			createdAt: applications.createdAt,
			updatedAt: applications.updatedAt,
			scholarship: {
				id: scholarships.id,
				title: scholarships.title,
			},
		})
		.from(applications)
		.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
		.where(
			and(
				eq(applications.id, applicationId),
				eq(applications.userId, userId),
				isNull(applications.deletedAt),
			),
		);

	if (!application) throw createHttpError(404, "Application not found");

	const stepRows = await db
		.select({
			id: applicationStepProgress.id,
			stepId: applicationStepProgress.stepId,
			stepOrder: applicationStepProgress.stepOrder,
			status: applicationStepProgress.status,
			reviewerNote: applicationStepProgress.reviewerNote,
			reviewedAt: applicationStepProgress.reviewedAt,
			title: scholarshipSteps.title,
			requiresDocument: scholarshipSteps.requiresDocument,
		})
		.from(applicationStepProgress)
		.innerJoin(scholarshipSteps, eq(scholarshipSteps.id, applicationStepProgress.stepId))
		.where(eq(applicationStepProgress.applicationId, applicationId))
		.orderBy(asc(applicationStepProgress.stepOrder));

	const docs = await db
		.select()
		.from(applicationDocuments)
		.where(eq(applicationDocuments.applicationId, applicationId));

	const steps = stepRows.map((s) => ({
		stepId: s.stepId,
		stepOrder: s.stepOrder,
		title: s.title,
		requiresDocument: s.requiresDocument,
		status: s.status,
		reviewerNote: s.reviewerNote,
		reviewedAt: s.reviewedAt,
		documents: docs.filter((d) => d.stepId === s.stepId),
	}));

	return { ...application, steps };
}

export async function withdrawApplication(userId: string, applicationId: string) {
	const [application] = await db
		.select({ id: applications.id, status: applications.status })
		.from(applications)
		.where(
			and(
				eq(applications.id, applicationId),
				eq(applications.userId, userId),
				isNull(applications.deletedAt),
			),
		);

	if (!application) throw createHttpError(404, "Application not found");

	if (application.status !== "pending")
		throw createHttpError(400, "Only pending applications can be withdrawn");

	await db
		.update(applications)
		.set({ deletedAt: new Date() })
		.where(eq(applications.id, applicationId));
}

export async function uploadStepDocument(
	userId: string,
	applicationId: string,
	stepId: string,
	cloudinaryUrl: string,
	documentLabel: string,
) {
	// Verify application belongs to user
	const [application] = await db
		.select({
			id: applications.id,
			agencyId: scholarships.agencyId,
		})
		.from(applications)
		.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
		.where(
			and(
				eq(applications.id, applicationId),
				eq(applications.userId, userId),
				isNull(applications.deletedAt),
			),
		);

	if (!application) throw createHttpError(404, "Application not found");

	// Verify step belongs to this application and is awaiting_document
	const [stepProgress] = await db
		.select({ id: applicationStepProgress.id, status: applicationStepProgress.status })
		.from(applicationStepProgress)
		.where(
			and(
				eq(applicationStepProgress.applicationId, applicationId),
				eq(applicationStepProgress.stepId, stepId),
			),
		);

	if (!stepProgress) throw createHttpError(404, "Step not found");
	if (stepProgress.status !== "awaiting_document")
		throw createHttpError(409, "This step is not awaiting a document");

	// Insert document and set step back to in_review
	const [doc] = await db
		.insert(applicationDocuments)
		.values({ applicationId, stepId, documentLabel, cloudinaryUrl })
		.returning();

	await db
		.update(applicationStepProgress)
		.set({ status: "in_review", updatedAt: new Date() })
		.where(eq(applicationStepProgress.id, stepProgress.id));

	// Notify agency owner
	if (application.agencyId) {
		const [agencyOwner] = await db
			.select({ userId: user.id })
			.from(member)
			.innerJoin(agencies, eq(agencies.orgId, member.organizationId))
			.innerJoin(user, eq(user.id, member.userId))
			.where(and(eq(agencies.id, application.agencyId), eq(member.role, "owner")));

		if (agencyOwner) {
			await notificationQueue.add("document-submitted", {
				userId: agencyOwner.userId,
				type: "document_submitted",
				title: "Document Submitted",
				body: `A student has uploaded a requested document for their application.`,
				metadata: { applicationId, stepId, documentLabel },
			});
		}
	}

	return {
		documentId: doc!.id,
		documentLabel: doc!.documentLabel,
		cloudinaryUrl: doc!.cloudinaryUrl,
		submittedAt: doc!.submittedAt,
		stepStatus: "in_review",
	};
}
