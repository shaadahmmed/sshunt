import { and, eq, isNull } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import { scholarships } from "@/db/schema/scholarship";
import { userProfiles } from "@/db/schema/user";
import type { RecommendationsQueryType } from "./recommendations.schema";

type ScholarshipRow = typeof scholarships.$inferSelect;
type ProfileRow = typeof userProfiles.$inferSelect;

interface FieldScore {
	points: number;
	max: number;
	matched: boolean;
}

interface ScoreBreakdown {
	degreeLevel: FieldScore;
	fieldOfStudy: FieldScore;
	nationality: FieldScore;
	gpa: FieldScore;
	gender: FieldScore;
	age: FieldScore;
}

function getAge(dateOfBirth: string | null): number | null {
	if (!dateOfBirth) return null;
	const today = new Date();
	const birth = new Date(dateOfBirth);
	let age = today.getFullYear() - birth.getFullYear();
	const m = today.getMonth() - birth.getMonth();
	if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
	return age;
}

function buildBreakdown(profile: ProfileRow, scholarship: ScholarshipRow): ScoreBreakdown {
	const degreeLevelMatched =
		!scholarship.degreeLevel ||
		scholarship.degreeLevel.toLowerCase() === (profile.degreeLevel ?? "").toLowerCase();

	const fieldMatched =
		!scholarship.fieldOfStudy ||
		scholarship.fieldOfStudy.toLowerCase() === (profile.fieldOfStudy ?? "").toLowerCase();

	const nationalityMatched =
		!scholarship.nationality ||
		scholarship.nationality.toLowerCase() === (profile.nationality ?? "").toLowerCase();

	const profileGpa = profile.gpa != null ? Number(profile.gpa) : null;
	const minGpa = scholarship.minGpa != null ? Number(scholarship.minGpa) : null;
	const maxGpa = scholarship.maxGpa != null ? Number(scholarship.maxGpa) : null;
	const gpaMatched =
		(minGpa == null || (profileGpa != null && profileGpa >= minGpa)) &&
		(maxGpa == null || (profileGpa != null && profileGpa <= maxGpa));

	const genderMatched =
		!scholarship.gender ||
		scholarship.gender === "any" ||
		scholarship.gender === profile.gender;

	const age = getAge(profile.dateOfBirth);
	const ageMatched =
		(scholarship.minAge == null || (age != null && age >= scholarship.minAge)) &&
		(scholarship.maxAge == null || (age != null && age <= scholarship.maxAge));

	return {
		degreeLevel: { points: degreeLevelMatched ? 30 : 0, max: 30, matched: degreeLevelMatched },
		fieldOfStudy: { points: fieldMatched ? 20 : 0, max: 20, matched: fieldMatched },
		nationality: { points: nationalityMatched ? 15 : 0, max: 15, matched: nationalityMatched },
		gpa: { points: gpaMatched ? 25 : 0, max: 25, matched: gpaMatched },
		gender: { points: genderMatched ? 5 : 0, max: 5, matched: genderMatched },
		age: { points: ageMatched ? 5 : 0, max: 5, matched: ageMatched },
	};
}

export function calculateMatchScore(profile: ProfileRow, scholarship: ScholarshipRow): number {
	return Object.values(buildBreakdown(profile, scholarship)).reduce(
		(sum, field) => sum + field.points,
		0,
	);
}

export async function getRecommendations(userId: string, query: RecommendationsQueryType) {
	const { page, limit, minScore } = query;

	const [profile, allScholarships] = await Promise.all([
		db
			.select()
			.from(userProfiles)
			.where(eq(userProfiles.userId, userId))
			.limit(1)
			.then((r) => r[0]),
		db
			.select()
			.from(scholarships)
			.where(and(eq(scholarships.status, "published"), isNull(scholarships.deletedAt))),
	]);

	if (!profile) throw createHttpError(403, "Onboarding not completed");

	const scored = allScholarships
		.map((s) => ({ ...s, matchScore: calculateMatchScore(profile, s) }))
		.filter((s) => s.matchScore >= minScore)
		.sort((a, b) => b.matchScore - a.matchScore);

	const total = scored.length;
	const offset = (page - 1) * limit;
	const data = scored.slice(offset, offset + limit);

	return {
		data,
		meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
	};
}

export async function getScholarshipScore(userId: string, scholarshipId: string) {
	const [profile, scholarship] = await Promise.all([
		db
			.select()
			.from(userProfiles)
			.where(eq(userProfiles.userId, userId))
			.limit(1)
			.then((r) => r[0]),
		db
			.select()
			.from(scholarships)
			.where(
				and(
					eq(scholarships.id, scholarshipId),
					eq(scholarships.status, "published"),
					isNull(scholarships.deletedAt),
				),
			)
			.limit(1)
			.then((r) => r[0]),
	]);

	if (!profile) throw createHttpError(403, "Onboarding not completed");
	if (!scholarship) throw createHttpError(404, "Scholarship not found");

	const breakdown = buildBreakdown(profile, scholarship);
	const matchScore = Object.values(breakdown).reduce((sum, f) => sum + f.points, 0);

	return { scholarshipId, matchScore, breakdown };
}
