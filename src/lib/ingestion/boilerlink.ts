import type { EventIngestor, IngestResult, RawEvent } from "./types";
import { upsertEvents } from "./upsert";

const BASE_URL = "https://boilerlink.purdue.edu/api/discovery/event/search";
const PAGE_SIZE = 10; // API caps at 10 per request
const MAX_PAGES = 200; // Safety cap (2000 events max)

interface BoilerLinkEvent {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  startsOn: string;
  endsOn: string | null;
  imagePath: string | null;
  organizationName: string;
  organizationId: number;
  theme: string | null;
  categoryNames: string[];
  visibility: string;
  status: string;
  latitude: number | null;
  longitude: number | null;
}

function transformEvent(e: BoilerLinkEvent): RawEvent | null {
  if (e.status !== "Approved" || e.visibility !== "Public") return null;

  const start = new Date(e.startsOn);
  if (isNaN(start.getTime())) return null;

  const end = e.endsOn ? new Date(e.endsOn) : null;

  const description = e.description
    ? e.description.replace(/<[^>]*>/g, "").trim()
    : null;

  const imageUrl = e.imagePath
    ? `https://se-images.campuslabs.com/clink/images/${e.imagePath}`
    : null;

  const categories: RawEvent["categories"] = [
    { type: "department", name: e.organizationName },
  ];
  if (e.theme) {
    categories.push({ type: "topic", name: e.theme });
  }
  for (const cat of e.categoryNames ?? []) {
    categories.push({ type: "event_type", name: cat });
  }

  const locationLower = (e.location ?? "").toLowerCase();
  let experience: RawEvent["experience"] = "inperson";
  if (locationLower.includes("virtual") || locationLower.includes("zoom") || locationLower.includes("online")) {
    experience = "virtual";
  }

  return {
    sourceId: String(e.id),
    source: "boilerlink",
    title: e.name,
    description,
    descriptionHtml: e.description,
    startTime: start,
    endTime: end && !isNaN(end.getTime()) ? end : null,
    allDay: false,
    locationName: e.location ?? null,
    room: null,
    address: null,
    latitude: e.latitude,
    longitude: e.longitude,
    experience,
    url: `https://boilerlink.purdue.edu/event/${e.id}`,
    imageUrl,
    isFree: true,
    ticketUrl: null,
    ticketCost: null,
    tags: [],
    categories,
  };
}

export const boilerlinkIngestor: EventIngestor = {
  source: "boilerlink",
  name: "BoilerLink Student Orgs",

  async ingest(): Promise<IngestResult> {
    const errors: string[] = [];
    const allRawEvents: RawEvent[] = [];

    // BoilerLink API ignores the filter param — we must filter client-side.
    // Sort newest-first so we get future events immediately, then stop
    // once we hit events older than 30 days in the past.
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 30);

    let skip = 0;
    let pageCount = 0;
    let hitCutoff = false;

    while (pageCount < MAX_PAGES && !hitCutoff) {
      try {
        const url = `${BASE_URL}?orderBy[0]=StartsOn desc&top=${PAGE_SIZE}&skip=${skip}&query=`;
        const res = await fetch(url, {
          signal: AbortSignal.timeout(15_000),
        });

        if (!res.ok) {
          errors.push(`Page ${pageCount}: HTTP ${res.status}`);
          break;
        }

        const data = await res.json();
        const events: BoilerLinkEvent[] = data.value ?? [];

        if (events.length === 0) break;

        for (const event of events) {
          // Check if we've gone past the cutoff
          const eventDate = new Date(event.startsOn);
          if (eventDate < cutoffDate) {
            hitCutoff = true;
            break;
          }

          const transformed = transformEvent(event);
          if (transformed) {
            allRawEvents.push(transformed);
          }
        }

        skip += PAGE_SIZE;
        pageCount++;
      } catch (err) {
        errors.push(`Page ${pageCount}: ${err instanceof Error ? err.message : String(err)}`);
        break;
      }
    }

    const { eventsCreated, eventsUpdated } = await upsertEvents(allRawEvents, "boilerlink");

    return {
      source: "boilerlink",
      eventsFound: allRawEvents.length,
      eventsCreated,
      eventsUpdated,
      errors,
    };
  },
};
