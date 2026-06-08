import { createId } from '@paralleldrive/cuid2';
import {
	decimal,
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
	varchar,
} from 'drizzle-orm/pg-core';
import { user } from './auth';

export const agencyScholarshipStatusEnum = pgEnum('agency_scholarship_status', [
	'draft',
	'published',
	'closed',
	'expired',
]);

export const agencyScholarships = pgTable('agency_scholarships', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	agencyUserId: text('agency_user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	title: varchar('title').notNull(),
	description: text('description'),
	status: agencyScholarshipStatusEnum('status').notNull().default('draft'),
	country: varchar('country'),
	fieldOfStudy: varchar('field_of_study'),
	degreeLevel: varchar('degree_level'),
	amount: decimal('amount', { precision: 12, scale: 2 }),
	currency: varchar('currency', { length: 3 }),
	deadline: timestamp('deadline'),
	eligibilityCriteria: text('eligibility_criteria'),
	requirements: text('requirements'),
	maxApplicants: integer('max_applicants'),
	currentApplicants: integer('current_applicants').notNull().default(0),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at')
		.notNull()
		.defaultNow()
		.$onUpdateFn(() => new Date()),
});
