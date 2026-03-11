import * as cheerio from "cheerio";
import type { EventIngestor, IngestResult, RawEvent } from "./types";
import { upsertEvents } from "./upsert";

const CCO_URL = "https://www.cco.purdue.edu/Events";

function parseEvents(html: string): RawEvent[] {
  const $ = cheerio.load(html);
  const events: RawEvent[] = [];

  // CCO events are typically listed in card/list format
  $(".event-item, .views-row, [class*='event']").each((i, el) => {
    const $el = $(el);
    const title =
      $el.find("h2, h3, .event-title, .field-title").first().text().trim();
    if (!title) return;

    const dateText = $el
      .find(".event-date, .date, time, .field-date")
      .first()
      .text()
      .trim();
    const location = $el
      .find(".event-location, .location, .field-location")
      .first()
      .text()
      .trim();
    const description = $el
      .find(".event-description, .summary, .field-body")
      .first()
      .text()
      .trim();
    const link = $el.find("a").first().attr("href");

    const startTime = dateText ? new Date(dateText) : null;
    if (!startTime || isNaN(startTime.getTime())) return;

    const fullUrl = link
      ? link.startsWith("http")
        ? link
        : `https://www.cco.purdue.edu${link}`
      : null;

    events.push({
      sourceId: `cco-${i}-${startTime.toISOString().slice(0, 10)}`,
      source: "cco",
      title,
      description: description || null,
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
      tags: ["career"],
      categories: [
        { type: "department", name: "Center for Career Opportunities" },
        { type: "event_type", name: "Career" },
      ],
    });
  });

  return events;
}

export const ccoIngestor: EventIngestor = {
  source: "cco",
  name: "CCO Career Services",

  async ingest(): Promise<IngestResult> {
    const errors: string[] = [];
    let rawEvents: RawEvent[] = [];

    try {
      const res = await fetch(CCO_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      rawEvents = parseEvents(html);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      return {
        source: "cco",
        eventsFound: 0,
        eventsCreated: 0,
        eventsUpdated: 0,
        errors,
      };
    }

    const { eventsCreated, eventsUpdated } = await upsertEvents(
      rawEvents,
      "cco"
    );

    return {
      source: "cco",
      eventsFound: rawEvents.length,
      eventsCreated,
      eventsUpdated,
      errors,
    };
  },
};
