import { createId } from '@paralleldrive/cuid2';
import {
	boolean,
	date,
	decimal,
	pgEnum,
	pgTable,
	text,
	timestamp,
	varchar,
} from 'drizzle-orm/pg-core';
import { user } from './auth';

export const genderEnum = pgEnum('gender', [
	'male',
	'female',
	'other',
	'prefer_not_to_say',
]);

export const degreeLevelEnum = pgEnum('degree_level', [
	'diploma',
	'bachelor',
	'master',
	'phd',
	'other',
]);

export const userProfiles = pgTable('user_profiles', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	userId: varchar('user_id')
		.notNull()
		.unique()
		.references(() => user.id, { onDelete: 'cascade' }),
	avatarUrl: varchar('avatar_url'),
	dateOfBirth: date('date_of_birth'),
	gender: genderEnum('gender'),
	nationality: varchar('nationality'),
	gpa: decimal('gpa', { precision: 3, scale: 2 }),
	degreeLevel: degreeLevelEnum('degree_level'),
	fieldOfStudy: varchar('field_of_study'),
	bio: text('bio'),
	isAlumni: boolean('is_alumni').notNull().default(false),
	onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at')
		.notNull()
		.defaultNow()
		.$onUpdateFn(() => new Date()),
});
