import { and, asc, count, desc, eq, isNull } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import {
	applicationDocuments,
	applicationStepProgress,
	applications,
} from "@/db/schema/application";
import { scholarshipSteps, scholarships } from "@/db/schema/scholarship";
import { user } from "@/db/schema/auth";
import { userProfiles } from "@/db/schema/user";
import { emailQueue } from "@/lib/queues/email.queue";
import { notificationQueue } from "@/lib/queues/notification.queue";
import { env } from "@/env";
import type {
	ListAgencyApplicationsQueryType,
	ReviewStepInput,
} from "./agency.schema";

export async function listAgencyApplications(
	agencyId: string,
	query: ListAgencyApplicationsQueryType,
) {
	const { page, limit, status, scholarshipId } = query;
	const offset = (page - 1) * limit;

	const conditions = and(
		eq(scholarships.agencyId, agencyId),
		isNull(applications.deletedAt),
		status ? eq(applications.status, status) : undefined,
		scholarshipId ? eq(applications.scholarshipId, scholarshipId) : undefined,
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
				},
				student: {
					id: user.id,
					name: user.name,
					email: user.email,
				},
			})
			.from(applications)
			.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
			.innerJoin(user, eq(user.id, applications.userId))
			.where(conditions)
			.orderBy(desc(applications.createdAt))
			.limit(limit)
			.offset(offset),
		db
			.select({ total: count() })
			.from(applications)
			.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
			.where(conditions),
	]);

	const total = totalResult[0]?.total ?? 0;
	return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
}

export async function getAgencyApplication(agencyId: string, applicationId: string) {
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
				agencyId: scholarships.agencyId,
			},
			student: {
				id: user.id,
				name: user.name,
				email: user.email,
			},
		})
		.from(applications)
		.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
		.innerJoin(user, eq(user.id, applications.userId))
		.where(and(eq(applications.id, applicationId), isNull(applications.deletedAt)));

	if (!application) throw createHttpError(404, "Application not found");
	if (application.scholarship.agencyId !== agencyId)
		throw createHttpError(403, "Application does not belong to this agency");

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

	const { scholarship, ...rest } = application;
	return { ...rest, scholarship: { id: scholarship.id, title: scholarship.title }, steps };
}

export async function reviewApplicationStep(
	agencyId: string,
	applicationId: string,
	stepId: string,
	body: ReviewStepInput,
) {
	const { action, reviewerNote } = body;

	// Fetch application and verify agency ownership
	const [application] = await db
		.select({
			id: applications.id,
			userId: applications.userId,
			status: applications.status,
			currentStepOrder: applications.currentStepOrder,
			agencyId: scholarships.agencyId,
			scholarshipTitle: scholarships.title,
		})
		.from(applications)
		.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
		.where(and(eq(applications.id, applicationId), isNull(applications.deletedAt)));

	if (!application) throw createHttpError(404, "Application not found");
	if (application.agencyId !== agencyId)
		throw createHttpError(403, "Application does not belong to this agency");

	// Fetch the step progress row by stepId
	const [stepProgress] = await db
		.select()
		.from(applicationStepProgress)
		.where(
			and(
				eq(applicationStepProgress.applicationId, applicationId),
				eq(applicationStepProgress.stepId, stepId),
			),
		);

	if (!stepProgress) throw createHttpError(404, "Step not found");

	// Must be the current active step
	if (stepProgress.stepOrder !== application.currentStepOrder)
		throw createHttpError(409, "Can only review the current active step");

	const now = new Date();

	if (action === "start_review") {
		if (stepProgress.status !== "pending")
			throw createHttpError(409, "Step is not in pending status");

		await db
			.update(applicationStepProgress)
			.set({ status: "in_review", updatedAt: now })
			.where(eq(applicationStepProgress.id, stepProgress.id));

		if (application.status === "pending") {
			await db
				.update(applications)
				.set({ status: "in_review", updatedAt: now })
				.where(eq(applications.id, applicationId));
		}

		return {
			stepId,
			stepStatus: "in_review",
			applicationStatus: "in_review",
			currentStepOrder: application.currentStepOrder,
		};
	}

	if (action === "approve") {
		if (stepProgress.status !== "in_review")
			throw createHttpError(409, "Step must be in_review to approve");

		await db
			.update(applicationStepProgress)
			.set({ status: "approved", reviewedAt: now, updatedAt: now })
			.where(eq(applicationStepProgress.id, stepProgress.id));

		// Check if this is the last step
		const totalResult = await db
			.select({ totalSteps: count() })
			.from(applicationStepProgress)
			.where(eq(applicationStepProgress.applicationId, applicationId));
		const totalSteps = totalResult[0]?.totalSteps ?? 0;

		const isLastStep = application.currentStepOrder >= totalSteps;

		if (isLastStep) {
			await db
				.update(applications)
				.set({ status: "accepted", updatedAt: now })
				.where(eq(applications.id, applicationId));

			await db
				.update(userProfiles)
				.set({ isAlumni: true, updatedAt: now })
				.where(eq(userProfiles.userId, application.userId));

			await Promise.all([
				notificationQueue.add("application-accepted", {
					userId: application.userId,
					type: "application_accepted",
					title: "Application Accepted",
					body: `Congratulations! Your application for "${application.scholarshipTitle}" has been accepted.`,
					metadata: { applicationId, scholarshipTitle: application.scholarshipTitle },
				}),
				emailQueue.add("application-status", {
					to: "", // resolved by notification worker via userId lookup
					template: "application-status",
					data: {
						applicationId,
						status: "accepted",
						scholarshipTitle: application.scholarshipTitle,
						dashboardUrl: `${env.BETTER_AUTH_URL}/home`,
					},
				}),
			]);

			return {
				stepId,
				stepStatus: "approved",
				applicationStatus: "accepted",
				currentStepOrder: application.currentStepOrder,
			};
		}

		// Advance to next step
		const nextStepOrder = application.currentStepOrder + 1;
		await db
			.update(applications)
			.set({ currentStepOrder: nextStepOrder, updatedAt: now })
			.where(eq(applications.id, applicationId));

		return {
			stepId,
			stepStatus: "approved",
			applicationStatus: "in_review",
			currentStepOrder: nextStepOrder,
		};
	}

	if (action === "request_document") {
		if (stepProgress.status !== "in_review")
			throw createHttpError(409, "Step must be in_review to request a document");

		await db
			.update(applicationStepProgress)
			.set({ status: "awaiting_document", reviewerNote: reviewerNote!, updatedAt: now })
			.where(eq(applicationStepProgress.id, stepProgress.id));

		await Promise.all([
			notificationQueue.add("application-document-requested", {
				userId: application.userId,
				type: "document_requested",
				title: "Document Requested",
				body: `The agency has requested a document for your application to "${application.scholarshipTitle}": ${reviewerNote}`,
				metadata: { applicationId, stepId, note: reviewerNote },
			}),
			emailQueue.add("application-status", {
				to: "",
				template: "application-status",
				data: {
					applicationId,
					status: "awaiting_document",
					scholarshipTitle: application.scholarshipTitle,
					reviewerNote,
					dashboardUrl: `${env.BETTER_AUTH_URL}/home`,
				},
			}),
		]);

		return {
			stepId,
			stepStatus: "awaiting_document",
			applicationStatus: application.status,
			currentStepOrder: application.currentStepOrder,
		};
	}

	// action === "reject"
	if (stepProgress.status !== "in_review")
		throw createHttpError(409, "Step must be in_review to reject");

	await db
		.update(applicationStepProgress)
		.set({ status: "rejected", reviewerNote: reviewerNote!, reviewedAt: now, updatedAt: now })
		.where(eq(applicationStepProgress.id, stepProgress.id));

	await db
		.update(applications)
		.set({
			status: "rejected",
			rejectionReason: reviewerNote!,
			rejectedAtStep: application.currentStepOrder,
			updatedAt: now,
		})
		.where(eq(applications.id, applicationId));

	await Promise.all([
		notificationQueue.add("application-rejected", {
			userId: application.userId,
			type: "application_rejected",
			title: "Application Rejected",
			body: `Your application for "${application.scholarshipTitle}" was rejected. Reason: ${reviewerNote}`,
			metadata: { applicationId, reason: reviewerNote },
		}),
		emailQueue.add("application-status", {
			to: "",
			template: "application-status",
			data: {
				applicationId,
				status: "rejected",
				scholarshipTitle: application.scholarshipTitle,
				rejectionReason: reviewerNote,
				dashboardUrl: `${env.BETTER_AUTH_URL}/home`,
			},
		}),
	]);

	return {
		stepId,
		stepStatus: "rejected",
		applicationStatus: "rejected",
		currentStepOrder: application.currentStepOrder,
	};
}

export async function rejectApplication(
	agencyId: string,
	applicationId: string,
	reason: string,
) {
	const [application] = await db
		.select({
			id: applications.id,
			userId: applications.userId,
			status: applications.status,
			currentStepOrder: applications.currentStepOrder,
			agencyId: scholarships.agencyId,
			scholarshipTitle: scholarships.title,
		})
		.from(applications)
		.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
		.where(and(eq(applications.id, applicationId), isNull(applications.deletedAt)));

	if (!application) throw createHttpError(404, "Application not found");
	if (application.agencyId !== agencyId)
		throw createHttpError(403, "Application does not belong to this agency");

	if (application.status !== "pending" && application.status !== "in_review")
		throw createHttpError(409, "Cannot reject an application that is already accepted or rejected");

	await db
		.update(applications)
		.set({
			status: "rejected",
			rejectionReason: reason,
			rejectedAtStep: application.currentStepOrder,
			updatedAt: new Date(),
		})
		.where(eq(applications.id, applicationId));

	await Promise.all([
		notificationQueue.add("application-rejected", {
			userId: application.userId,
			type: "application_rejected",
			title: "Application Rejected",
			body: `Your application for "${application.scholarshipTitle}" was rejected. Reason: ${reason}`,
			metadata: { applicationId, reason },
		}),
		emailQueue.add("application-status", {
			to: "",
			template: "application-status",
			data: {
				applicationId,
				status: "rejected",
				scholarshipTitle: application.scholarshipTitle,
				rejectionReason: reason,
				dashboardUrl: `${env.BETTER_AUTH_URL}/home`,
			},
		}),
	]);

	return {
		id: applicationId,
		status: "rejected",
		rejectionReason: reason,
		rejectedAtStep: application.currentStepOrder,
	};
}
