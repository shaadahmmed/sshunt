import 'dotenv/config';
import { toNodeHandler } from 'better-auth/node';
import cors from 'cors';
import express, { type Application } from 'express';
import createHttpError from 'http-errors';
import adminRouter from './app/admin/admin.route';
import agencyRouter from './app/agency/agency.route';
import agencyOnboardingRouter from './app/agency-onboarding/agency-onboarding.route';
import alumniRouter from './app/alumni/alumni.route';
import applicationsRouter from './app/applications/applications.route';
import chatRouter from './app/chat/chat.route';
import countriesRouter from './app/countries/countries.route';
import onboardingRouter from './app/onboarding/onboarding.route';
import recommendationsRouter from './app/recommendations/recommendations.route';
import scholarshipRouter from './app/scholarship/scholarship.route';
import scraperRouter from './app/scraper/scraper.route';
import teamRouter from './app/team/team.route';
import userRouter from './app/user/user.route';
import { env } from './env';
import { auth } from './lib/auth';
import { errorMiddleware } from './middleware/error.middleware';

const app: Application = express();

app.use(
	cors({
		origin: env.ORIGIN,
		credentials: true,
		methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
	}),
);

app.all('/api/auth/*splat', toNodeHandler(auth));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_, res) => {
	res.status(200).json({ status: 'ok' });
});

app.use('/api/onboarding', onboardingRouter);
app.use('/api/agency-onboarding', agencyOnboardingRouter);
app.use('/api/agency', agencyRouter);
app.use('/api/team', teamRouter);
app.use('/api/scholarships', scholarshipRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/recommendations', recommendationsRouter);
app.use('/api/alumni', alumniRouter);
app.use('/api/chat', chatRouter);
app.use('/api/countries', countriesRouter);
app.use('/api/scraper', scraperRouter);
app.use('/api/user', userRouter);
app.use('/api/admin', adminRouter);

app.use((_, __, next) => {
	next(createHttpError.NotFound());
});

app.use(errorMiddleware);

export default app;
