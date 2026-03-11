import * as cheerio from "cheerio";
import type { EventIngestor, IngestResult, RawEvent } from "./types";
import { upsertEvents } from "./upsert";

const INNOVATES_URL = "https://purdueinnovates.org/events/";

interface JsonLdEvent {
  "@type": string;
  name: string;
  description?: string;
  url?: string;
  startDate: string;
  endDate?: string;
  eventAttendanceMode?: string;
  location?: { "@type": string; name?: string; address?: unknown };
  image?: string;
}

function transformEvent(e: JsonLdEvent): RawEvent | null {
  if (e["@type"] !== "Event") return null;

  const start = new Date(e.startDate);
  if (isNaN(start.getTime())) return null;

  const end = e.endDate ? new Date(e.endDate) : null;

  let experience: RawEvent["experience"] = "inperson";
  if (e.eventAttendanceMode?.includes("Online")) {
    experience = "virtual";
  } else if (e.eventAttendanceMode?.includes("Mixed")) {
    experience = "hybrid";
  }

  // Stable sourceId from URL slug
  const slug = e.url
    ? new URL(e.url).pathname.replace(/\/$/, "").split("/").pop() ?? ""
    : "";
  const sourceId = slug || `innovates-${start.toISOString().slice(0, 10)}-${e.name.slice(0, 20)}`;

  return {
    sourceId,
    source: "purdue_innovates",
    title: e.name,
    description: e.description
      ? e.description.replace(/<[^>]*>/g, "").trim().slice(0, 2000)
      : null,
    descriptionHtml: null,
    startTime: start,
    endTime: end && !isNaN(end.getTime()) ? end : null,
    allDay: false,
    locationName: e.location?.name ?? null,
    room: null,
    address: null,
    latitude: null,
    longitude: null,
    experience,
    url: e.url ?? null,
    imageUrl: e.image ?? null,
    isFree: true,
    ticketUrl: null,
    ticketCost: null,
    tags: ["entrepreneurship", "innovation"],
    categories: [
      { type: "department", name: "Purdue Innovates" },
      { type: "topic", name: "Entrepreneurship" },
    ],
  };
}

export const purdueInnovatesIngestor: EventIngestor = {
  source: "purdue_innovates",
  name: "Purdue Innovates (Foundry/Morgan)",

  async ingest(): Promise<IngestResult> {
    const errors: string[] = [];
    let rawEvents: RawEvent[] = [];

    try {
      const res = await fetch(INNOVATES_URL, {
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const html = await res.text();
      const $ = cheerio.load(html);

      // Extract JSON-LD structured data
      const scripts = $('script[type="application/ld+json"]');
      const allEvents: JsonLdEvent[] = [];

      scripts.each((_, el) => {
        try {
          const content = $(el).html();
          if (!content) return;
          const parsed = JSON.parse(content);
          const items = Array.isArray(parsed) ? parsed : [parsed];
          for (const item of items) {
            if (item["@type"] === "Event") {
              allEvents.push(item);
            }
          }
        } catch {
          // Skip malformed JSON-LD blocks
        }
      });

      for (const event of allEvents) {
        const transformed = transformEvent(event);
        if (transformed) rawEvents.push(transformed);
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      return {
        source: "purdue_innovates",
        eventsFound: 0,
        eventsCreated: 0,
        eventsUpdated: 0,
        errors,
      };
    }

    const { eventsCreated, eventsUpdated } = await upsertEvents(rawEvents, "purdue_innovates");

    return {
      source: "purdue_innovates",
      eventsFound: rawEvents.length,
      eventsCreated,
      eventsUpdated,
      errors,
    };
  },
};
