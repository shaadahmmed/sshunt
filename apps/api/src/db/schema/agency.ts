import { createId } from '@paralleldrive/cuid2';
import {
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
	varchar,
} from 'drizzle-orm/pg-core';
import { organization } from './auth';

export const agencyStatusEnum = pgEnum('agency_status', [
	'pending',
	'approved',
	'rejected',
	'suspended',
]);

export const agencies = pgTable('agencies', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	orgId: varchar('org_id')
		.notNull()
		.unique()
		.references(() => organization.id, { onDelete: 'cascade' }),
	// profile fields (filled during agency onboarding)
	description: text('description'),
	websiteUrl: varchar('website_url'),
	logoUrl: varchar('logo_url'),
	phone: varchar('phone'),
	address: text('address'),
	registrationNumber: varchar('registration_number'),
	contactPersonName: varchar('contact_person_name'),
	contactPersonPosition: varchar('contact_person_position'),
	agencyType: varchar('agency_type'),
	foundedYear: integer('founded_year'),
	bio: text('bio'),
	licenseNumber: varchar('license_number'),
	// status
	status: agencyStatusEnum('status').notNull().default('pending'),
	rejectionReason: text('rejection_reason'),
	approvedAt: timestamp('approved_at'),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at')
		.notNull()
		.defaultNow()
		.$onUpdateFn(() => new Date()),
	deletedAt: timestamp('deleted_at'),
});

export const agencyDocuments = pgTable('agency_documents', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	agencyId: varchar('agency_id')
		.notNull()
		.references(() => agencies.id, { onDelete: 'cascade' }),
	documentType: varchar('document_type').notNull(),
	cloudinaryUrl: varchar('cloudinary_url').notNull(),
	createdAt: timestamp('created_at').notNull().defaultNow(),
});
