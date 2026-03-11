import type { EventIngestor, IngestResult, RawEvent } from "./types";
import { upsertEvents } from "./upsert";

const FEED_URL = "https://ag.purdue.edu/events/_data/current-live.json";

interface AgEvent {
  id: string | number;
  title: string;
  body?: string;
  startDate: string;
  endDate?: string;
  location?: string;
  building?: string;
  url?: string;
  image?: string;
  eventType?: string[];
  allDay?: boolean;
}

function transformEvent(e: AgEvent): RawEvent {
  return {
    sourceId: String(e.id),
    source: "ag_college",
    title: e.title,
    description: e.body ? stripHtml(e.body) : null,
    descriptionHtml: e.body ?? null,
    startTime: new Date(e.startDate),
    endTime: e.endDate ? new Date(e.endDate) : null,
    allDay: e.allDay ?? false,
    locationName: e.location ?? e.building ?? null,
    room: null,
    address: null,
    latitude: null,
    longitude: null,
    experience: "inperson",
    url: e.url ?? null,
    imageUrl: e.image ?? null,
    isFree: true,
    ticketUrl: null,
    ticketCost: null,
    tags: [],
    categories: [
      { type: "department", name: "Agriculture" },
      ...(e.eventType ?? []).map((t) => ({ type: "event_type", name: t })),
    ],
  };
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").trim();
}

export const agCollegeIngestor: EventIngestor = {
  source: "ag_college",
  name: "College of Agriculture",

  async ingest(): Promise<IngestResult> {
    const errors: string[] = [];
    let rawEvents: RawEvent[] = [];

    try {
      const res = await fetch(FEED_URL);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data: AgEvent[] = await res.json();
      rawEvents = data.map(transformEvent);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      return {
        source: "ag_college",
        eventsFound: 0,
        eventsCreated: 0,
        eventsUpdated: 0,
        errors,
      };
    }

    const { eventsCreated, eventsUpdated } = await upsertEvents(rawEvents, "ag_college");

    return {
      source: "ag_college",
      eventsFound: rawEvents.length,
      eventsCreated,
      eventsUpdated,
      errors,
    };
  },
};
