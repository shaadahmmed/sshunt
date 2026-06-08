import z from "zod";

export const AgencyInfoSchema = z.object({
	agencyName: z.string().min(2, "Agency name is required"),
	agencyDescription: z.string().min(10, "Description must be at least 10 characters"),
	agencyPhone: z.string().min(7, "Enter a valid phone number"),
	agencyAddress: z.string().min(5, "Address is required"),
	agencyRegistrationNumber: z.string().min(1, "Registration number is required"),
	contactPersonName: z.string().min(2, "Contact person name is required"),
	contactPersonPosition: z.string().min(2, "Position is required"),
	agencyWebsite: z.string().url("Enter a valid URL").nullish().or(z.literal("")),
	agencyType: z.string().nullish(),
	foundedYear: z.number().int().min(1800).max(new Date().getFullYear()).nullish(),
});
export type AgencyInfoType = z.infer<typeof AgencyInfoSchema>;

export const AgencyDetailsSchema = z.object({
	bio: z.string().max(1000).nullish(),
	licenseNumber: z.string().nullish(),
});
export type AgencyDetailsType = z.infer<typeof AgencyDetailsSchema>;
