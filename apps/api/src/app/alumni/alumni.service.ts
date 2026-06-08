import { and, desc, eq, ilike, isNull } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import { applications } from "@/db/schema/application";
import { user } from "@/db/schema/auth";
import { scholarships } from "@/db/schema/scholarship";
import { userProfiles } from "@/db/schema/user";
import { redis } from "@/lib/redis";
import type { ListAlumniQueryType } from "./alumni.schema";

const PRESENCE_PREFIX = "alumni:presence:";

function presenceKey(userId: string) {
	return `${PRESENCE_PREFIX}${userId}`;
}

async function attachPresence<T extends { id: string }>(rows: T[]): Promise<(T & { isOnline: boolean })[]> {
	if (rows.length === 0) return [];
	const keys = rows.map((r) => presenceKey(r.id));
	const values = await redis.mget(...keys);
	return rows.map((r, i) => ({ ...r, isOnline: values[i] === "1" }));
}

async function buildAlumniProfile(userId: string) {
	const [profile] = await db
		.select({
			id: user.id,
			name: user.name,
			avatarUrl: userProfiles.avatarUrl,
			bio: userProfiles.bio,
			degreeLevel: userProfiles.degreeLevel,
			fieldOfStudy: userProfiles.fieldOfStudy,
			nationality: userProfiles.nationality,
			isAlumni: userProfiles.isAlumni,
		})
		.from(userProfiles)
		.innerJoin(user, eq(user.id, userProfiles.userId))
		.where(eq(userProfiles.userId, userId));

	if (!profile) return null;

	// Find the accepted scholarship title
	const [accepted] = await db
		.select({ title: scholarships.title })
		.from(applications)
		.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
		.where(and(eq(applications.userId, userId), eq(applications.status, "accepted"), isNull(applications.deletedAt)))
		.orderBy(desc(applications.createdAt))
		.limit(1);

	return {
		id: profile.id,
		name: profile.name,
		avatarUrl: profile.avatarUrl,
		bio: profile.bio,
		degreeLevel: profile.degreeLevel,
		fieldOfStudy: profile.fieldOfStudy,
		nationality: profile.nationality,
		acceptedScholarship: accepted?.title ?? null,
		isAlumni: profile.isAlumni,
	};
}

export async function listAlumni(query: ListAlumniQueryType) {
	const { page, limit, fieldOfStudy, degreeLevel, onlineOnly } = query;
	const offset = (page - 1) * limit;

	const conditions = and(
		eq(userProfiles.isAlumni, true),
		fieldOfStudy ? ilike(userProfiles.fieldOfStudy, `%${fieldOfStudy}%`) : undefined,
		degreeLevel ? eq(userProfiles.degreeLevel, degreeLevel) : undefined,
	);

	const rows = await db
		.select({
			id: user.id,
			name: user.name,
			avatarUrl: userProfiles.avatarUrl,
			bio: userProfiles.bio,
			degreeLevel: userProfiles.degreeLevel,
			fieldOfStudy: userProfiles.fieldOfStudy,
			nationality: userProfiles.nationality,
		})
		.from(userProfiles)
		.innerJoin(user, eq(user.id, userProfiles.userId))
		.where(conditions)
		.orderBy(desc(userProfiles.updatedAt))
		.limit(limit)
		.offset(offset);

	// Fetch accepted scholarship titles in one query
	const userIds = rows.map((r) => r.id);
	let acceptedMap: Record<string, string> = {};

	if (userIds.length > 0) {
		const acceptedRows = await db
			.select({ userId: applications.userId, title: scholarships.title })
			.from(applications)
			.innerJoin(scholarships, eq(scholarships.id, applications.scholarshipId))
			.where(and(eq(applications.status, "accepted"), isNull(applications.deletedAt)));

		acceptedMap = Object.fromEntries(
			acceptedRows
				.filter((r) => userIds.includes(r.userId))
				.map((r) => [r.userId, r.title]),
		);
	}

	const withScholarship = rows.map((r) => ({
		...r,
		acceptedScholarship: acceptedMap[r.id] ?? null,
	}));

	const withPresence = await attachPresence(withScholarship);

	const data = onlineOnly ? withPresence.filter((r) => r.isOnline) : withPresence;

	// Get total count separately (before onlineOnly filter since presence is runtime)
	const totalRows = await db
		.select({ id: user.id })
		.from(userProfiles)
		.innerJoin(user, eq(user.id, userProfiles.userId))
		.where(conditions);

	const total = totalRows.length;

	return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
}

export async function getAlumniById(alumniUserId: string) {
	const profile = await buildAlumniProfile(alumniUserId);
	if (!profile) throw createHttpError(404, "Alumni not found");
	if (!profile.isAlumni) throw createHttpError(404, "User is not an alumni");

	const [withPresence] = await attachPresence([profile]);
	return withPresence;
}

export async function getMyAlumniProfile(userId: string) {
	const profile = await buildAlumniProfile(userId);
	if (!profile) throw createHttpError(404, "Profile not found");
	if (!profile.isAlumni) throw createHttpError(403, "You are not an alumni");

	const [withPresence] = await attachPresence([profile]);
	return withPresence;
}
