import { createId } from '@paralleldrive/cuid2';
import {
	boolean,
	decimal,
	integer,
	pgTable,
	timestamp,
	varchar,
} from 'drizzle-orm/pg-core';
import { user } from './auth';

export const userEducation = pgTable('user_education', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	userId: varchar('user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	currentLevel: varchar('current_level'),
	institution: varchar('institution').notNull(),
	subject: varchar('subject'),
	gpa: decimal('gpa', { precision: 4, scale: 2 }),
	gpaOutOf: integer('gpa_out_of'),
	passingYear: integer('passing_year'),
	isCurrentlyStudying: boolean('is_currently_studying').notNull().default(false),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	updatedAt: timestamp('updated_at')
		.notNull()
		.defaultNow()
		.$onUpdateFn(() => new Date()),
});
