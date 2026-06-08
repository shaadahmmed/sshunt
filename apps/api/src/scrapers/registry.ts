import { scholarshipbdScraper } from "./scholarshipbd.scraper";
import type { ScrapedScholarship } from "./types";

export type ScraperFn = (baseUrl: string) => Promise<ScrapedScholarship[]>;

// Maps the scraper_sources.scraper_key DB value to its implementation.
// Add a new entry here when a new source is added to the DB.
export const scraperRegistry: Record<string, ScraperFn> = {
	scholarshipbd: scholarshipbdScraper,
};
