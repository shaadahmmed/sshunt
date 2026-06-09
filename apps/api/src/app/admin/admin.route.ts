import { type RequestHandler, Router } from 'express';
import { requireAdmin } from '@/middleware/admin.middleware';
import { requireAuth } from '@/middleware/auth.middleware';
import { validate } from '@/middleware/validate.middleware';
import {
	approveAgencyHandler,
	banUserHandler,
	forceDeleteScholarshipHandler,
	getAgencyHandler,
	getStatsHandler,
	getUserHandler,
	listAgenciesHandler,
	listAuditLogsHandler,
	listScholarshipsHandler,
	listUsersHandler,
	rejectAgencyHandler,
	suspendAgencyHandler,
	unbanUserHandler,
} from './admin.controller';
import { BanUserSchema, RejectAgencySchema } from './admin.schema';

const adminRouter: Router = Router();

adminRouter.use(requireAuth as unknown as RequestHandler);
adminRouter.use(requireAdmin as unknown as RequestHandler);

// Stats
adminRouter.get('/stats', getStatsHandler as unknown as RequestHandler);

// Agencies
adminRouter.get('/agencies', listAgenciesHandler as unknown as RequestHandler);
adminRouter.get('/agencies/:id', getAgencyHandler as unknown as RequestHandler);
adminRouter.post(
	'/agencies/:id/approve',
	approveAgencyHandler as unknown as RequestHandler,
);
adminRouter.post(
	'/agencies/:id/reject',
	validate(RejectAgencySchema),
	rejectAgencyHandler as unknown as RequestHandler,
);
adminRouter.post(
	'/agencies/:id/suspend',
	suspendAgencyHandler as unknown as RequestHandler,
);

// Users
adminRouter.get('/users', listUsersHandler as unknown as RequestHandler);
adminRouter.get('/users/:id', getUserHandler as unknown as RequestHandler);
adminRouter.post(
	'/users/:id/ban',
	validate(BanUserSchema),
	banUserHandler as unknown as RequestHandler,
);
adminRouter.post(
	'/users/:id/unban',
	unbanUserHandler as unknown as RequestHandler,
);

// Scholarships
adminRouter.get(
	'/scholarships',
	listScholarshipsHandler as unknown as RequestHandler,
);
adminRouter.delete(
	'/scholarships/:id',
	forceDeleteScholarshipHandler as unknown as RequestHandler,
);

// Audit logs
adminRouter.get(
	'/audit-logs',
	listAuditLogsHandler as unknown as RequestHandler,
);

export default adminRouter;
