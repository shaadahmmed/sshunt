export const UserRole = {
	USER: 'user',
	AGENCY_ADMIN: 'agency-admin',
	AGENCY_MODERATOR: 'agency-moderator',
	ADMIN: 'admin',
} as const

export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export const ScholarshipStatus = {
	DRAFT: 'draft',
	PUBLISHED: 'published',
	CLOSED: 'closed',
} as const

export type ScholarshipStatus = (typeof ScholarshipStatus)[keyof typeof ScholarshipStatus]

export const ScholarshipType = {
	INTERNAL: 'internal',
	EXTERNAL: 'external',
} as const

export type ScholarshipType = (typeof ScholarshipType)[keyof typeof ScholarshipType]

export const ApplicationStatus = {
	PENDING: 'pending',
	UNDER_REVIEW: 'under_review',
	APPROVED: 'approved',
	REJECTED: 'rejected',
} as const

export type ApplicationStatus = (typeof ApplicationStatus)[keyof typeof ApplicationStatus]

export const AgencyStatus = {
	PENDING: 'pending',
	APPROVED: 'approved',
	REJECTED: 'rejected',
} as const

export type AgencyStatus = (typeof AgencyStatus)[keyof typeof AgencyStatus]
