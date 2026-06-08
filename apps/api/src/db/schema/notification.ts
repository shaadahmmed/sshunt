import { createId } from '@paralleldrive/cuid2';
import {
	boolean,
	jsonb,
	pgTable,
	text,
	timestamp,
	varchar,
} from 'drizzle-orm/pg-core';

export const notifications = pgTable('notifications', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	userId: varchar('user_id').notNull(),
	type: varchar('type').notNull(),
	title: varchar('title').notNull(),
	body: text('body').notNull(),
	isRead: boolean('is_read').notNull().default(false),
	metadata: jsonb('metadata'),
	createdAt: timestamp('created_at').notNull().defaultNow(),
});
