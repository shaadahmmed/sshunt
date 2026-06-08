import { createId } from '@paralleldrive/cuid2';
import {
	boolean,
	decimal,
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	varchar,
} from 'drizzle-orm/pg-core';
import { agencies } from './agency';

export const scholarshipTypeEnum = pgEnum('scholarship_type', [
	'internal',
	'external',
]);

export const scholarshipStatusEnum = pgEnum('scholarship_status', [
	'draft',
	'published',
	'closed',
]);

export const scholarshipGenderEnum = pgEnum('scholarship_gender', [
	'male',
	'female',
	'any',
]);

export const scraperSources = pgTable('scraper_sources', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	name: varchar('name').notNull(),
	baseUrl: varchar('base_url').notNull().unique(),
	scraperKey: varchar('scraper_key').notNull(),
	cronSchedule: varchar('cron_schedule').notNull(),
	isActive: boolean('is_active').notNull().default(true),
	lastScrapedAt: timestamp('last_scraped_at'),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at')
		.notNull()
		.defaultNow()
		.$onUpdateFn(() => new Date()),
});

export const scholarships = pgTable(
	'scholarships',
	{
		id: varchar('id').primaryKey().$defaultFn(() => createId()),
		agencyId: varchar('agency_id').references(() => agencies.id, {
			onDelete: 'set null',
		}),
		scraperSourceId: varchar('scraper_source_id').references(
			() => scraperSources.id,
			{ onDelete: 'set null' },
		),
		title: varchar('title').notNull(),
		description: text('description'),
		type: scholarshipTypeEnum('type').notNull(),
		status: scholarshipStatusEnum('status').notNull().default('draft'),
		sourceUrl: varchar('source_url'),
		externalId: varchar('external_id'),
		scrapedAt: timestamp('scraped_at'),
		coverImageUrl: varchar('cover_image_url'),
		amount: decimal('amount', { precision: 12, scale: 2 }),
		currency: varchar('currency', { length: 3 }),
		deadline: timestamp('deadline'),
		minGpa: decimal('min_gpa', { precision: 3, scale: 2 }),
		maxGpa: decimal('max_gpa', { precision: 3, scale: 2 }),
		minAge: integer('min_age'),
		maxAge: integer('max_age'),
		degreeLevel: varchar('degree_level'),
		fieldOfStudy: varchar('field_of_study'),
		nationality: varchar('nationality'),
		gender: scholarshipGenderEnum('gender'),
		financialNeed: boolean('financial_need'),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at')
			.notNull()
			.defaultNow()
			.$onUpdateFn(() => new Date()),
		deletedAt: timestamp('deleted_at'),
	},
	(t) => [
		uniqueIndex('scholarships_dedup_idx').on(t.scraperSourceId, t.externalId),
	],
);

export const scholarshipSteps = pgTable('scholarship_steps', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	scholarshipId: varchar('scholarship_id')
		.notNull()
		.references(() => scholarships.id, { onDelete: 'cascade' }),
	stepOrder: integer('step_order').notNull(),
	title: varchar('title').notNull(),
	description: text('description'),
	requiresDocument: boolean('requires_document').notNull().default(false),
	createdAt: timestamp('created_at').notNull().defaultNow(),
});
