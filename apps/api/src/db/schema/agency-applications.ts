import { createId } from '@paralleldrive/cuid2';
import {
	pgEnum,
	pgTable,
	text,
	timestamp,
	varchar,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import { agencyScholarships } from './agency-scholarship';

export const agencyApplicationStatusEnum = pgEnum('agency_application_status', [
	'pending',
	'under_review',
	'accepted',
	'rejected',
	'waitlisted',
]);

export const agencyApplications = pgTable('agency_applications', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	scholarshipId: varchar('scholarship_id')
		.notNull()
		.references(() => agencyScholarships.id, { onDelete: 'cascade' }),
	studentUserId: text('student_user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	agencyUserId: text('agency_user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	documentsUrl: varchar('documents_url'),
	status: agencyApplicationStatusEnum('status').notNull().default('pending'),
	notes: text('notes'),
	reviewedAt: timestamp('reviewed_at'),
	reviewedBy: text('reviewed_by').references(() => user.id, { onDelete: 'set null' }),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at')
		.notNull()
		.defaultNow()
		.$onUpdateFn(() => new Date()),
});
