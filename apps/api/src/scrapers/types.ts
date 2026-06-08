export interface ScrapedScholarship {
	externalId: string;
	title: string;
	description?: string;
	sourceUrl: string;
	coverImageUrl?: string;
	amount?: string;
	currency?: string;
	deadline?: Date;
	degreeLevel?: string;
	fieldOfStudy?: string;
	nationality?: string;
}
