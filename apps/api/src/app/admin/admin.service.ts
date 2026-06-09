import { and, count, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import createHttpError from 'http-errors';
import {
	approveAgency,
	getAgencyById,
	rejectAgency,
} from '@/app/agency/agency.service';
import db from '@/db';
import { adminAuditLogs } from '@/db/schema/admin-audit-log';
import { agencies } from '@/db/schema/agency';
import { applications } from '@/db/schema/application';
import { member, organization, user } from '@/db/schema/auth';
import { scholarships } from '@/db/schema/scholarship';
import type {
	AgencyListQueryType,
	BanUserInput,
	UserListQueryType,
} from './admin.schema';

// ─── Audit log ────────────────────────────────────────────────────────────────

async function insertAuditLog(
	adminId: string,
	action: string,
	targetType: string,
	targetId: string,
	metadata?: unknown,
) {
	await db.insert(adminAuditLogs).values({
		adminId,
		action,
		targetType,
		targetId,
		metadata: metadata ?? null,
	});
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export async function getAdminStats() {
	const [[userRow], agencyRows, scholarshipRows, [appRow]] = await Promise.all([
		db.select({ total: count() }).from(user),
		db
			.select({ status: agencies.status, total: count() })
			.from(agencies)
			.groupBy(agencies.status),
		db
			.select({ status: scholarships.status, total: count() })
			.from(scholarships)
			.where(isNull(scholarships.deletedAt))
			.groupBy(scholarships.status),
		db
			.select({ total: count() })
			.from(applications)
			.where(isNull(applications.deletedAt)),
	]);

	const agencyByStatus = Object.fromEntries(
		agencyRows.map((r) => [r.status, r.total]),
	);
	const scholarshipByStatus = Object.fromEntries(
		scholarshipRows.map((r) => [r.status, r.total]),
	);

	return {
		users: { total: userRow?.total ?? 0 },
		agencies: {
			pending: agencyByStatus.pending ?? 0,
			approved: agencyByStatus.approved ?? 0,
			rejected: agencyByStatus.rejected ?? 0,
			suspended: agencyByStatus.suspended ?? 0,
		},
		scholarships: {
			total: scholarshipRows.reduce((s, r) => s + r.total, 0),
			draft: scholarshipByStatus.draft ?? 0,
			published: scholarshipByStatus.published ?? 0,
			closed: scholarshipByStatus.closed ?? 0,
		},
		applications: { total: appRow?.total ?? 0 },
	};
}

// ─── Agencies ─────────────────────────────────────────────────────────────────

export async function adminListAgencies(query: AgencyListQueryType) {
	const { page, limit, status } = query;
	const offset = (page - 1) * limit;

	const whereClause = status ? eq(agencies.status, status) : undefined;

	const [rows, [countRow]] = await Promise.all([
		db
			.select({
				id: agencies.id,
				orgId: agencies.orgId,
				orgName: organization.name,
				description: agencies.description,
				agencyType: agencies.agencyType,
				status: agencies.status,
				createdAt: agencies.createdAt,
				ownerId: user.id,
				ownerName: user.name,
				ownerEmail: user.email,
			})
			.from(agencies)
			.innerJoin(organization, eq(organization.id, agencies.orgId))
			.innerJoin(
				member,
				and(
					eq(member.organizationId, agencies.orgId),
					eq(member.role, 'owner'),
				),
			)
			.innerJoin(user, eq(user.id, member.userId))
			.where(whereClause)
			.orderBy(desc(agencies.createdAt))
			.limit(limit)
			.offset(offset),
		db
			.select({ total: sql<number>`count(*)::int` })
			.from(agencies)
			.where(whereClause),
	]);

	return { rows, total: countRow?.total ?? 0 };
}

export { getAgencyById as adminGetAgency };

export async function adminApproveAgency(adminId: string, agencyId: string) {
	const agency = await approveAgency(agencyId);
	await insertAuditLog(adminId, 'agency.approve', 'agency', agencyId, {
		orgName: agency.orgName,
	});
	return agency;
}

export async function adminRejectAgency(
	adminId: string,
	agencyId: string,
	reason: string,
) {
	const agency = await rejectAgency(agencyId, reason);
	await insertAuditLog(adminId, 'agency.reject', 'agency', agencyId, {
		reason,
		orgName: agency.orgName,
	});
	return agency;
}

export async function adminSuspendAgency(adminId: string, agencyId: string) {
	const [existing] = await db
		.select({ id: agencies.id, status: agencies.status })
		.from(agencies)
		.where(eq(agencies.id, agencyId));
	if (!existing) throw createHttpError(404, 'Agency not found');
	if (existing.status === 'suspended')
		throw createHttpError(400, 'Agency is already suspended');

	await db
		.update(agencies)
		.set({ status: 'suspended' })
		.where(eq(agencies.id, agencyId));

	const agency = await getAgencyById(agencyId);
	await insertAuditLog(adminId, 'agency.suspend', 'agency', agencyId, {
		orgName: agency.orgName,
	});
	return agency;
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function adminListUsers(query: UserListQueryType) {
	const { page, limit, search } = query;
	const offset = (page - 1) * limit;

	const searchFilter = search
		? or(ilike(user.name, `%${search}%`), ilike(user.email, `%${search}%`))
		: undefined;

	const [rows, [countRow]] = await Promise.all([
		db
			.select({
				id: user.id,
				name: user.name,
				email: user.email,
				username: user.username,
				role: user.role,
				banned: user.banned,
				banReason: user.banReason,
				banExpires: user.banExpires,
				onboardingCompleted: user.onboardingCompleted,
				createdAt: user.createdAt,
			})
			.from(user)
			.where(searchFilter)
			.orderBy(desc(user.createdAt))
			.limit(limit)
			.offset(offset),
		db
			.select({ total: sql<number>`count(*)::int` })
			.from(user)
			.where(searchFilter),
	]);

	return { rows, total: countRow?.total ?? 0 };
}

export async function adminGetUser(userId: string) {
	const [row] = await db
		.select({
			id: user.id,
			name: user.name,
			email: user.email,
			username: user.username,
			role: user.role,
			banned: user.banned,
			banReason: user.banReason,
			banExpires: user.banExpires,
			onboardingCompleted: user.onboardingCompleted,
			createdAt: user.createdAt,
		})
		.from(user)
		.where(eq(user.id, userId));

	if (!row) throw createHttpError(404, 'User not found');
	return row;
}

export async function adminBanUser(
	adminId: string,
	userId: string,
	input: BanUserInput,
) {
	const [existing] = await db
		.select({ id: user.id, banned: user.banned })
		.from(user)
		.where(eq(user.id, userId));
	if (!existing) throw createHttpError(404, 'User not found');
	if (existing.banned) throw createHttpError(400, 'User is already banned');

	const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
	await db
		.update(user)
		.set({ banned: true, banReason: input.reason, banExpires: expiresAt })
		.where(eq(user.id, userId));
	await insertAuditLog(adminId, 'user.ban', 'user', userId, {
		reason: input.reason,
		expiresAt,
	});
	return adminGetUser(userId);
}

export async function adminUnbanUser(adminId: string, userId: string) {
	const [existing] = await db
		.select({ id: user.id, banned: user.banned })
		.from(user)
		.where(eq(user.id, userId));
	if (!existing) throw createHttpError(404, 'User not found');
	if (!existing.banned) throw createHttpError(400, 'User is not banned');

	await db
		.update(user)
		.set({ banned: false, banReason: null, banExpires: null })
		.where(eq(user.id, userId));
	await insertAuditLog(adminId, 'user.unban', 'user', userId);
	return adminGetUser(userId);
}

// ─── Scholarships ─────────────────────────────────────────────────────────────

export async function adminListScholarships(page: number, limit: number) {
	const offset = (page - 1) * limit;

	const [rows, [countRow]] = await Promise.all([
		db
			.select({
				id: scholarships.id,
				title: scholarships.title,
				type: scholarships.type,
				status: scholarships.status,
				agencyId: scholarships.agencyId,
				deadline: scholarships.deadline,
				createdAt: scholarships.createdAt,
				deletedAt: scholarships.deletedAt,
			})
			.from(scholarships)
			.orderBy(desc(scholarships.createdAt))
			.limit(limit)
			.offset(offset),
		db.select({ total: sql<number>`count(*)::int` }).from(scholarships),
	]);

	return { rows, total: countRow?.total ?? 0 };
}

export async function adminForceDeleteScholarship(
	adminId: string,
	scholarshipId: string,
) {
	const [existing] = await db
		.select({ id: scholarships.id })
		.from(scholarships)
		.where(eq(scholarships.id, scholarshipId));
	if (!existing) throw createHttpError(404, 'Scholarship not found');

	await db
		.update(scholarships)
		.set({ deletedAt: new Date() })
		.where(eq(scholarships.id, scholarshipId));
	await insertAuditLog(
		adminId,
		'scholarship.force_delete',
		'scholarship',
		scholarshipId,
	);
}

// ─── Audit logs ───────────────────────────────────────────────────────────────

export async function adminListAuditLogs(page: number, limit: number) {
	const offset = (page - 1) * limit;

	const [rows, [countRow]] = await Promise.all([
		db
			.select({
				id: adminAuditLogs.id,
				adminId: adminAuditLogs.adminId,
				adminName: user.name,
				adminEmail: user.email,
				action: adminAuditLogs.action,
				targetType: adminAuditLogs.targetType,
				targetId: adminAuditLogs.targetId,
				metadata: adminAuditLogs.metadata,
				createdAt: adminAuditLogs.createdAt,
			})
			.from(adminAuditLogs)
			.innerJoin(user, eq(user.id, adminAuditLogs.adminId))
			.orderBy(desc(adminAuditLogs.createdAt))
			.limit(limit)
			.offset(offset),
		db.select({ total: sql<number>`count(*)::int` }).from(adminAuditLogs),
	]);

	return { rows, total: countRow?.total ?? 0 };
}
