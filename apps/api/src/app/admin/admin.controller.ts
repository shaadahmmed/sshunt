import type { Response } from 'express';
import { sendList, sendSuccess } from '@/helper/response';
import type { AuthenticatedRequest } from '@/middleware/auth.middleware';
import {
	AgencyListQuerySchema,
	type BanUserInput,
	ListQuerySchema,
	type RejectAgencyInput,
	UserListQuerySchema,
} from './admin.schema';
import {
	adminApproveAgency,
	adminBanUser,
	adminForceDeleteScholarship,
	adminGetAgency,
	adminGetUser,
	adminListAgencies,
	adminListAuditLogs,
	adminListScholarships,
	adminListUsers,
	adminRejectAgency,
	adminSuspendAgency,
	adminUnbanUser,
	getAdminStats,
} from './admin.service';

// ─── Stats ────────────────────────────────────────────────────────────────────

export async function getStatsHandler(
	_req: AuthenticatedRequest,
	res: Response,
) {
	const stats = await getAdminStats();
	sendSuccess(res, stats, 'Stats retrieved');
}

// ─── Agencies ─────────────────────────────────────────────────────────────────

export async function listAgenciesHandler(
	req: AuthenticatedRequest,
	res: Response,
) {
	const query = AgencyListQuerySchema.parse(req.query);
	const { rows, total } = await adminListAgencies(query);
	sendList(
		res,
		rows,
		{ total, page: query.page, limit: query.limit },
		'Agencies fetched',
	);
}

export async function getAgencyHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	const agency = await adminGetAgency(req.params.id);
	sendSuccess(res, agency, 'Agency fetched');
}

export async function approveAgencyHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	const agency = await adminApproveAgency(req.user.id, req.params.id);
	sendSuccess(res, agency, 'Agency approved');
}

export async function rejectAgencyHandler(
	req: AuthenticatedRequest<{ id: string }, unknown, RejectAgencyInput>,
	res: Response,
) {
	const agency = await adminRejectAgency(
		req.user.id,
		req.params.id,
		req.body.reason,
	);
	sendSuccess(res, agency, 'Agency rejected');
}

export async function suspendAgencyHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	const agency = await adminSuspendAgency(req.user.id, req.params.id);
	sendSuccess(res, agency, 'Agency suspended');
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function listUsersHandler(
	req: AuthenticatedRequest,
	res: Response,
) {
	const query = UserListQuerySchema.parse(req.query);
	const { rows, total } = await adminListUsers(query);
	sendList(
		res,
		rows,
		{ total, page: query.page, limit: query.limit },
		'Users fetched',
	);
}

export async function getUserHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	const u = await adminGetUser(req.params.id);
	sendSuccess(res, u, 'User fetched');
}

export async function banUserHandler(
	req: AuthenticatedRequest<{ id: string }, unknown, BanUserInput>,
	res: Response,
) {
	const u = await adminBanUser(req.user.id, req.params.id, req.body);
	sendSuccess(res, u, 'User banned');
}

export async function unbanUserHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	const u = await adminUnbanUser(req.user.id, req.params.id);
	sendSuccess(res, u, 'User unbanned');
}

// ─── Scholarships ─────────────────────────────────────────────────────────────

export async function listScholarshipsHandler(
	req: AuthenticatedRequest,
	res: Response,
) {
	const { page, limit } = ListQuerySchema.parse(req.query);
	const { rows, total } = await adminListScholarships(page, limit);
	sendList(res, rows, { total, page, limit }, 'Scholarships fetched');
}

export async function forceDeleteScholarshipHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	await adminForceDeleteScholarship(req.user.id, req.params.id);
	sendSuccess(res, null, 'Scholarship deleted');
}

// ─── Audit logs ───────────────────────────────────────────────────────────────

export async function listAuditLogsHandler(
	req: AuthenticatedRequest,
	res: Response,
) {
	const { page, limit } = ListQuerySchema.parse(req.query);
	const { rows, total } = await adminListAuditLogs(page, limit);
	sendList(res, rows, { total, page, limit }, 'Audit logs fetched');
}
