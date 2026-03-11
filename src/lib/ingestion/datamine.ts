import * as cheerio from "cheerio";
import type { EventIngestor, IngestResult, RawEvent } from "./types";
import { upsertEvents } from "./upsert";

const DATAMINE_URL = "https://datamine.purdue.edu/events/";

interface JsonLdEvent {
  "@type": string;
  name: string;
  description?: string;
  url?: string;
  startDate: string;
  endDate?: string;
  eventAttendanceMode?: string;
  location?: { "@type": string; name: string };
}

function transformEvent(e: JsonLdEvent, index: number): RawEvent | null {
  const start = new Date(e.startDate);
  if (isNaN(start.getTime())) return null;

  const end = e.endDate ? new Date(e.endDate) : null;

  let experience: RawEvent["experience"] = "inperson";
  if (e.eventAttendanceMode?.includes("Online")) {
    experience = "virtual";
  } else if (e.eventAttendanceMode?.includes("Mixed")) {
    experience = "hybrid";
  }

  // Create a stable sourceId from the URL or title+date
  const slug = e.url
    ? new URL(e.url).pathname.replace(/\/$/, "").split("/").pop() ?? `dm-${index}`
    : `dm-${index}-${start.toISOString().slice(0, 10)}`;

  return {
    sourceId: slug,
    source: "datamine",
    title: e.name,
    description: e.description ?? null,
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
    imageUrl: null,
    isFree: true,
    ticketUrl: null,
    ticketCost: null,
    tags: ["data science", "data mine"],
    categories: [
      { type: "department", name: "The Data Mine" },
      { type: "topic", name: "Science and Technology" },
    ],
  };
}

export const datamineIngestor: EventIngestor = {
  source: "datamine",
  name: "The Data Mine",

  async ingest(): Promise<IngestResult> {
    const errors: string[] = [];
    let rawEvents: RawEvent[] = [];

    try {
      const res = await fetch(DATAMINE_URL, {
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const html = await res.text();
      const $ = cheerio.load(html);

      // Extract JSON-LD structured data
      const jsonLdScript = $('script[type="application/ld+json"]').first().html();
      if (!jsonLdScript) {
        throw new Error("No JSON-LD found on page");
      }

      const jsonLd: JsonLdEvent[] = JSON.parse(jsonLdScript);
      const eventItems = Array.isArray(jsonLd) ? jsonLd : [jsonLd];

      for (let i = 0; i < eventItems.length; i++) {
        const item = eventItems[i];
        if (item["@type"] !== "Event") continue;
        const transformed = transformEvent(item, i);
        if (transformed) rawEvents.push(transformed);
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      return {
        source: "datamine",
        eventsFound: 0,
        eventsCreated: 0,
        eventsUpdated: 0,
        errors,
      };
    }

    const { eventsCreated, eventsUpdated } = await upsertEvents(rawEvents, "datamine");

    return {
      source: "datamine",
      eventsFound: rawEvents.length,
      eventsCreated,
      eventsUpdated,
      errors,
    };
  },
};
