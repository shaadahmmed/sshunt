import * as cheerio from "cheerio";
import type { ScrapedScholarship } from "./types";

// Scrapes scholarship listings from scholarshipbd.com.
// CSS selectors target the WordPress-based listing layout.
// Update selectors here if the site layout changes.
export async function scholarshipbdScraper(baseUrl: string): Promise<ScrapedScholarship[]> {
	const res = await fetch(`${baseUrl}/scholarships/`);
	if (!res.ok) throw new Error(`[scholarshipbd] HTTP ${res.status}`);

	const html = await res.text();
	const $ = cheerio.load(html);
	const results: ScrapedScholarship[] = [];

	$("article, .scholarship-item, .post-item").each((_, el) => {
		const $el = $(el);

		const titleEl = $el.find("h2 a, h3 a, .entry-title a").first();
		const title = titleEl.text().trim();
		const href = titleEl.attr("href");
		if (!title || !href) return;

		const sourceUrl = href.startsWith("http") ? href : `${baseUrl}${href}`;
		const externalId = sourceUrl
			.replace(/^https?:\/\/[^/]+/, "")
			.replace(/^\/|\/$/g, "")
			.replace(/\//g, "-");

		const description =
			$el.find(".entry-summary, .excerpt, .post-excerpt, p").first().text().trim() || undefined;

		const coverImageUrl = $el.find("img").first().attr("src") ?? undefined;

		const deadlineText = $el.find(".deadline, [class*='deadline']").first().text().trim();
		const deadline = deadlineText ? parseDateLoose(deadlineText) : undefined;

		results.push({
			externalId,
			title,
			sourceUrl,
			...(description && { description }),
			...(coverImageUrl && { coverImageUrl }),
			...(deadline && { deadline }),
		});
	});

	return results;
}

function parseDateLoose(raw: string): Date | undefined {
	const d = new Date(raw);
	return Number.isNaN(d.getTime()) ? undefined : d;
}
