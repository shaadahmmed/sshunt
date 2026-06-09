import { createId } from '@paralleldrive/cuid2';
import { jsonb, pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { user } from './auth';

export const adminAuditLogs = pgTable('admin_audit_logs', {
	id: varchar('id')
		.primaryKey()
		.$defaultFn(() => createId()),
	adminId: text('admin_id')
		.notNull()
		.references(() => user.id),
	action: varchar('action', { length: 100 }).notNull(),
	targetType: varchar('target_type', { length: 50 }).notNull(),
	targetId: varchar('target_id').notNull(),
	metadata: jsonb('metadata'),
	createdAt: timestamp('created_at').notNull().defaultNow(),
});
