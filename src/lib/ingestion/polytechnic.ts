import * as cheerio from "cheerio";
import type { EventIngestor, IngestResult, RawEvent } from "./types";
import { upsertEvents } from "./upsert";

const POLY_URL = "https://polytechnic.purdue.edu/events";

function parseDate(dateStr: string): Date | null {
  // Handles formats like "March 10, 2026, 7:00 - 8:00pm"
  // or "March 26, 2026, 9:30am - 7:00pm"
  const cleaned = dateStr.replace(/\s+/g, " ").trim();
  // Try to extract just the start date+time
  const match = cleaned.match(
    /(\w+ \d{1,2},\s*\d{4})(?:,?\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)))?/i
  );
  if (!match) return null;

  const datePartStr = match[1]; // "March 26, 2026"
  const timePart = match[2]; // "9:30am" or null

  if (timePart) {
    const d = new Date(`${datePartStr} ${timePart}`);
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(datePartStr);
  return isNaN(d.getTime()) ? null : d;
}

function parseEvents(html: string): RawEvent[] {
  const $ = cheerio.load(html);
  const events: RawEvent[] = [];

  // Polytechnic uses Drupal — events are in various container formats
  // Try multiple selector strategies
  const seen = new Set<string>();

  // Strategy: find all links that point to /events/...
  $('a[href*="/events/"]').each((i, el) => {
    const $a = $(el);
    const href = $a.attr("href") ?? "";
    if (!href.includes("/events/") || href === "/events" || href === "/events/" || href.includes("submit")) return;

    const title = $a.text().trim();
    if (!title || title.length < 5) return;
    if (seen.has(href)) return;
    seen.add(href);

    // Date lives in a .col container 2-3 levels up from the link
    const $col = $a.closest(".col, .col-1, [class*='col-']");
    const $parent = $col.length ? $col : $a.parent().parent().parent();
    const parentText = $parent.text().replace(/\s+/g, " ");

    // Try to find a date in the surrounding text
    const dateMatch = parentText.match(
      /(\w+ \d{1,2},\s*\d{4}(?:,?\s*\d{1,2}(?::\d{2})?\s*[-–]?\s*\d{0,2}(?::\d{2})?\s*(?:am|pm))?)/i
    );
    const startTime = dateMatch ? parseDate(dateMatch[0]) : null;
    if (!startTime) return;

    // Location — look for text after the date
    const afterDate = dateMatch
      ? parentText.slice(parentText.indexOf(dateMatch[0]) + dateMatch[0].length)
      : "";
    const locationMatch = afterDate.match(/^\s*[-–]?\s*(.+?)(?:\n|$)/);
    const location = locationMatch ? locationMatch[1].trim() : null;

    const fullUrl = href.startsWith("http")
      ? href
      : `https://polytechnic.purdue.edu${href}`;

    // Stable sourceId from the URL slug
    const slug = href.replace(/\/$/, "").split("/").pop() ?? `poly-${i}`;

    const experience: RawEvent["experience"] =
      location && /virtual/i.test(location) ? "virtual" : "inperson";

    events.push({
      sourceId: slug,
      source: "polytechnic",
      title,
      description: null,
      descriptionHtml: null,
      startTime,
      endTime: null,
      allDay: false,
      locationName: location && location.length < 100 ? location : null,
      room: null,
      address: null,
      latitude: null,
      longitude: null,
      experience,
      url: fullUrl,
      imageUrl: null,
      isFree: true,
      ticketUrl: null,
      ticketCost: null,
      tags: [],
      categories: [
        { type: "department", name: "Polytechnic Institute" },
      ],
    });
  });

  return events;
}

export const polytechnicIngestor: EventIngestor = {
  source: "polytechnic",
  name: "Polytechnic Institute",

  async ingest(): Promise<IngestResult> {
    const errors: string[] = [];
    let rawEvents: RawEvent[] = [];

    try {
      const res = await fetch(POLY_URL, {
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      rawEvents = parseEvents(html);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      return {
        source: "polytechnic",
        eventsFound: 0,
        eventsCreated: 0,
        eventsUpdated: 0,
        errors,
      };
    }

    const { eventsCreated, eventsUpdated } = await upsertEvents(
      rawEvents,
      "polytechnic"
    );

    return {
      source: "polytechnic",
      eventsFound: rawEvents.length,
      eventsCreated,
      eventsUpdated,
      errors,
    };
  },
};
