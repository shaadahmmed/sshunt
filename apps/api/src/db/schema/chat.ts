import { createId } from '@paralleldrive/cuid2';
import {
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	varchar,
} from 'drizzle-orm/pg-core';

export const conversations = pgTable(
	'conversations',
	{
		id: varchar('id').primaryKey().$defaultFn(() => createId()),
		alumniId: varchar('alumni_id').notNull(),
		studentId: varchar('student_id').notNull(),
		createdAt: timestamp('created_at').notNull().defaultNow(),
		updatedAt: timestamp('updated_at')
			.notNull()
			.defaultNow()
			.$onUpdateFn(() => new Date()),
		deletedAt: timestamp('deleted_at'),
	},
	(t) => [
		uniqueIndex('conversations_unique_idx').on(t.alumniId, t.studentId),
	],
);

export const messages = pgTable('messages', {
	id: varchar('id').primaryKey().$defaultFn(() => createId()),
	conversationId: varchar('conversation_id')
		.notNull()
		.references(() => conversations.id, { onDelete: 'cascade' }),
	senderId: varchar('sender_id').notNull(),
	content: text('content'),
	fileUrl: varchar('file_url'),
	fileName: varchar('file_name'),
	fileType: varchar('file_type'),
	createdAt: timestamp('created_at').notNull().defaultNow(),
	deletedAt: timestamp('deleted_at'),
});
