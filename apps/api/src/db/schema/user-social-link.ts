import { createId } from '@paralleldrive/cuid2';
import { pgTable, timestamp, unique, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

export const userSocialLinks = pgTable(
	'user_social_links',
	{
		id: varchar('id').primaryKey().$defaultFn(() => createId()),
		userId: varchar('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		platform: varchar('platform').notNull(),
		url: varchar('url').notNull(),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at')
			.notNull()
			.defaultNow()
			.$onUpdateFn(() => new Date()),
	},
	(t) => [unique('user_social_link_unique').on(t.userId, t.platform)],
);
