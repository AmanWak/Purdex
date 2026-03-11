import * as cheerio from "cheerio";
import type { EventIngestor, IngestResult, RawEvent } from "./types";
import { upsertEvents } from "./upsert";

const PHARMACY_URL = "https://pharmacy.purdue.edu/events";

function parseEvents(html: string): RawEvent[] {
  const $ = cheerio.load(html);
  const events: RawEvent[] = [];

  // WordPress event listing
  $(".tribe-events-calendar-list__event, .type-tribe_events, .event-item, article").each(
    (i, el) => {
      const $el = $(el);
      const title = $el
        .find(
          "h2 a, h3 a, .tribe-events-calendar-list__event-title a, .entry-title a"
        )
        .first()
        .text()
        .trim();
      if (!title) return;

      const dateText = $el
        .find(
          "time, .tribe-events-calendar-list__event-datetime, .event-date, .published"
        )
        .first()
        .attr("datetime") ??
        $el
          .find(
            "time, .tribe-events-calendar-list__event-datetime, .event-date"
          )
          .first()
          .text()
          .trim();

      const location = $el
        .find(
          ".tribe-events-calendar-list__event-venue, .event-location, .tribe-venue"
        )
        .first()
        .text()
        .trim();

      const link = $el
        .find("h2 a, h3 a, .entry-title a")
        .first()
        .attr("href");

      const startTime = dateText ? new Date(dateText) : null;
      if (!startTime || isNaN(startTime.getTime())) return;

      const fullUrl = link
        ? link.startsWith("http")
          ? link
          : `https://pharmacy.purdue.edu${link}`
        : null;

      events.push({
        sourceId: `pharm-${i}-${startTime.toISOString().slice(0, 10)}`,
        source: "pharmacy",
        title,
        description: null,
        descriptionHtml: null,
        startTime,
        endTime: null,
        allDay: false,
        locationName: location || null,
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
        tags: ["pharmacy"],
        categories: [
          { type: "department", name: "College of Pharmacy" },
        ],
      });
    }
  );

  return events;
}

export const pharmacyIngestor: EventIngestor = {
  source: "pharmacy",
  name: "College of Pharmacy",

  async ingest(): Promise<IngestResult> {
    const errors: string[] = [];
    let rawEvents: RawEvent[] = [];

    try {
      const res = await fetch(PHARMACY_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      rawEvents = parseEvents(html);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      return {
        source: "pharmacy",
        eventsFound: 0,
        eventsCreated: 0,
        eventsUpdated: 0,
        errors,
      };
    }

    const { eventsCreated, eventsUpdated } = await upsertEvents(
      rawEvents,
      "pharmacy"
    );

    return {
      source: "pharmacy",
      eventsFound: rawEvents.length,
      eventsCreated,
      eventsUpdated,
      errors,
    };
  },
};
