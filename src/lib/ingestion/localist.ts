import type { EventIngestor, IngestResult, RawEvent } from "./types";
import { upsertEvents } from "./upsert";

const BASE_URL = "https://events.purdue.edu/api/2/events";
const PAGE_SIZE = 100;
const DAYS_AHEAD = 90;

interface LocalistEvent {
  event: {
    id: number;
    title: string;
    description: string | null;
    description_text: string | null;
    location_name: string | null;
    room_number: string | null;
    address: string | null;
    geo: { latitude: string | null; longitude: string | null } | null;
    experience: string | null;
    url: string | null;
    localist_url: string | null;
    photo_url: string | null;
    ticket_url: string | null;
    ticket_cost: string | null;
    free: boolean;
    event_instances: { event_instance: { start: string; end: string | null; all_day: boolean } }[];
    filters: Record<string, { id: number; name: string }[]>;
    tags: string[];
    custom_fields?: Record<string, unknown>;
  };
}

interface LocalistResponse {
  events: LocalistEvent[];
  page: { current: number; total: number };
}

function transformEvent(item: LocalistEvent): RawEvent | null {
  const e = item.event;
  const instance = e.event_instances?.[0]?.event_instance;
  if (!instance) return null;

  const categories: RawEvent["categories"] = [];

  // Extract categories from Localist filter groups
  if (e.filters) {
    for (const [filterType, values] of Object.entries(e.filters)) {
      for (const v of values) {
        categories.push({
          type: mapFilterType(filterType),
          name: v.name,
          id: String(v.id),
        });
      }
    }
  }

  let experience: RawEvent["experience"] = null;
  if (e.experience === "inperson" || e.experience === "virtual" || e.experience === "hybrid") {
    experience = e.experience;
  }

  return {
    sourceId: String(e.id),
    source: "localist",
    title: e.title,
    description: e.description_text ?? null,
    descriptionHtml: e.description ?? null,
    startTime: new Date(instance.start),
    endTime: instance.end ? new Date(instance.end) : null,
    allDay: instance.all_day ?? false,
    locationName: e.location_name ?? null,
    room: e.room_number ?? null,
    address: e.address ?? null,
    latitude: e.geo?.latitude ? parseFloat(e.geo.latitude) : null,
    longitude: e.geo?.longitude ? parseFloat(e.geo.longitude) : null,
    experience,
    url: e.localist_url ?? e.url ?? null,
    imageUrl: e.photo_url ?? null,
    isFree: e.free ?? true,
    ticketUrl: e.ticket_url ?? null,
    ticketCost: e.ticket_cost ?? null,
    tags: e.tags ?? [],
    categories,
  };
}

function mapFilterType(raw: string): string {
  const map: Record<string, string> = {
    departments: "department",
    event_types: "event_type",
    event_topic: "topic",
    event_audience: "audience",
  };
  return map[raw] ?? raw;
}

export const localistIngestor: EventIngestor = {
  source: "localist",
  name: "Purdue Localist API",

  async ingest(): Promise<IngestResult> {
    const errors: string[] = [];
    const allRawEvents: RawEvent[] = [];
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages) {
      try {
        const url = `${BASE_URL}?pp=${PAGE_SIZE}&page=${page}&days=${DAYS_AHEAD}`;
        const res = await fetch(url);

        if (!res.ok) {
          errors.push(`Page ${page}: HTTP ${res.status}`);
          break;
        }

        const data: LocalistResponse = await res.json();
        totalPages = data.page.total;

        for (const item of data.events) {
          const transformed = transformEvent(item);
          if (transformed) {
            allRawEvents.push(transformed);
          }
        }

        page++;
      } catch (err) {
        errors.push(`Page ${page}: ${err instanceof Error ? err.message : String(err)}`);
        break;
      }
    }

    const { eventsCreated, eventsUpdated } = await upsertEvents(allRawEvents, "localist");

    return {
      source: "localist",
      eventsFound: allRawEvents.length,
      eventsCreated,
      eventsUpdated,
      errors,
    };
  },
};
