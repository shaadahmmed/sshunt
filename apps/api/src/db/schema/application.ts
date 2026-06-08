import { createId } from '@paralleldrive/cuid2';
import {
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	varchar,
} from 'drizzle-orm/pg-core';
import { scholarshipSteps, scholarships } from './scholarship';

export const applicationStatusEnum = pgEnum('application_status', [
	'pending',
	'in_review',
	'accepted',
	'rejected',
]);

export const stepStatusEnum = pgEnum('step_status', [
	'pending',
	'in_review',
	'awaiting_document',
	'approved',
	'rejected',
]);

export const applications = pgTable(
	'applications',
	{
		id: varchar('id').primaryKey().$defaultFn(() => createId()),
		scholarshipId: varchar('scholarship_id')
			.notNull()
			.references(() => scholarships.id, { onDelete: 'restrict' }),
		userId: varchar('user_id').notNull(),
		status: applicationStatusEnum('status').notNull().default('pending'),
		currentStepOrder: integer('current_step_order').notNull().default(1),
		rejectionReason: text('rejection_reason'),
		rejectedAtStep: integer('rejected_at_step'),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at')
			.notNull()
			.defaultNow()
			.$onUpdateFn(() => new Date()),
		deletedAt: timestamp('deleted_at'),
	},
	(t) => [
		uniqueIndex('applications_unique_idx').on(t.scholarshipId, t.userId),
	],
);

export const applicationStepProgress = pgTable('application_step_progress', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	applicationId: varchar('application_id')
		.notNull()
		.references(() => applications.id, { onDelete: 'cascade' }),
	stepId: varchar('step_id')
		.notNull()
		.references(() => scholarshipSteps.id, { onDelete: 'restrict' }),
	stepOrder: integer('step_order').notNull(),
	status: stepStatusEnum('status').notNull().default('pending'),
	reviewerNote: text('reviewer_note'),
	reviewedAt: timestamp('reviewed_at'),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at')
		.notNull()
		.defaultNow()
		.$onUpdateFn(() => new Date()),
});

export const applicationDocuments = pgTable('application_documents', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	applicationId: varchar('application_id')
		.notNull()
		.references(() => applications.id, { onDelete: 'cascade' }),
	stepId: varchar('step_id')
		.notNull()
		.references(() => scholarshipSteps.id, { onDelete: 'restrict' }),
	documentLabel: varchar('document_label').notNull(),
	cloudinaryUrl: varchar('cloudinary_url').notNull(),
	submittedAt: timestamp('submitted_at').notNull().defaultNow(),
});
