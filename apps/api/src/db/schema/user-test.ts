import { createId } from '@paralleldrive/cuid2';
import { pgTable, timestamp, unique, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

export const userTests = pgTable(
	'user_tests',
	{
		id: varchar('id').primaryKey().$defaultFn(() => createId()),
		userId: varchar('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		testName: varchar('test_name').notNull(),
		score: varchar('score'),
		maxScore: varchar('max_score'),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at')
			.notNull()
			.defaultNow()
			.$onUpdateFn(() => new Date()),
	},
	(t) => [unique('user_test_unique').on(t.userId, t.testName)],
);
