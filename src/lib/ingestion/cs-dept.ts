import * as cheerio from "cheerio";
import type { EventIngestor, IngestResult, RawEvent } from "./types";
import { upsertEvents } from "./upsert";

const CS_ANNOUNCEMENTS_URL =
  "https://www.cs.purdue.edu/corporate/announcements/";

/**
 * CS Department scraper.
 *
 * The announcements index page lists links like:
 *   <p><a href="humana3.10.html"><strong>Title, 3/10</strong></a></p>
 *
 * Each detail page contains the full event info as plain text paragraphs.
 * We scrape the index for links, then fetch each detail page.
 */

function parseDateFromTitle(title: string): Date | null {
  // Titles end with patterns like "3/10", "3/10 & 11", "3/5"
  const match = title.match(/(\d{1,2})\/(\d{1,2})(?:\s|$)/);
  if (!match) return null;
  const month = parseInt(match[1]);
  const day = parseInt(match[2]);
  // Assume current academic year
  const year = 2026;
  const date = new Date(year, month - 1, day);
  return isNaN(date.getTime()) ? null : date;
}

async function fetchDetailPage(
  url: string
): Promise<{ description: string; location: string | null; time: string | null }> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return { description: "", location: null, time: null };
    const html = await res.text();
    const $ = cheerio.load(html);

    // Get the main content area
    const mainContent = $("#maincontent, .content, main, article")
      .first()
      .text()
      .trim();
    const description = mainContent.slice(0, 1000);

    // Try to extract location (often mentions LWSN, HAAS, etc.)
    const locMatch = mainContent.match(
      /(LWSN|Lawson|HAAS|MATH|WALC|PMU|Stewart Center)[^\n,]*/i
    );
    const location = locMatch ? locMatch[0].trim() : null;

    // Try to extract time (patterns like "10am - 2pm", "3:30-4:30pm")
    const timeMatch = mainContent.match(
      /(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*[-–]\s*\d{1,2}(?::\d{2})?\s*(?:am|pm))/i
    );
    const time = timeMatch ? timeMatch[0] : null;

    return { description, location, time };
  } catch {
    return { description: "", location: null, time: null };
  }
}

export const csDeptIngestor: EventIngestor = {
  source: "cs_dept",
  name: "CS Department",

  async ingest(): Promise<IngestResult> {
    const errors: string[] = [];
    const rawEvents: RawEvent[] = [];

    try {
      const res = await fetch(CS_ANNOUNCEMENTS_URL, {
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const $ = cheerio.load(html);

      // Each announcement is a <p> containing an <a> with <strong> text
      const links: { title: string; href: string }[] = [];
      $("p a").each((_, el) => {
        const $a = $(el);
        const title = $a.text().trim();
        const href = $a.attr("href");
        if (title && href && !href.startsWith("http") && href.endsWith(".html")) {
          links.push({ title, href });
        }
      });

      // Fetch detail pages (limit concurrency to avoid hammering the server)
      for (const link of links) {
        const date = parseDateFromTitle(link.title);
        if (!date) continue; // Skip non-event announcements

        const fullUrl = `${CS_ANNOUNCEMENTS_URL}${link.href}`;
        const detail = await fetchDetailPage(fullUrl);

        // Create a stable sourceId from the filename
        const sourceId = link.href.replace(".html", "");

        rawEvents.push({
          sourceId,
          source: "cs_dept",
          title: link.title,
          description: detail.description || null,
          descriptionHtml: null,
          startTime: date,
          endTime: null,
          allDay: !detail.time, // If we found a specific time, it's not all-day
          locationName: detail.location,
          room: null,
          address: null,
          latitude: null,
          longitude: null,
          experience: "inperson",
          url: fullUrl,
          imageUrl: null,
          isFree: true,
          ticketUrl: null,
          ticketCost: null,
          tags: ["computer science"],
          categories: [
            { type: "department", name: "Computer Science" },
          ],
        });
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      return {
        source: "cs_dept",
        eventsFound: 0,
        eventsCreated: 0,
        eventsUpdated: 0,
        errors,
      };
    }

    const { eventsCreated, eventsUpdated } = await upsertEvents(rawEvents, "cs_dept");

    return {
      source: "cs_dept",
      eventsFound: rawEvents.length,
      eventsCreated,
      eventsUpdated,
      errors,
    };
  },
};
