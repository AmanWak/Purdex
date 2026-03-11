import { db } from "@/lib/db";
import { events, eventCategories } from "@/lib/db/schema";
import { sql, eq } from "drizzle-orm";
import type { RawEvent, IngestResult } from "./types";

const BATCH_SIZE = 25;
const MAX_RETRIES = 2;

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function upsertSingleEvent(
  raw: RawEvent
): Promise<"created" | "updated" | null> {
  const result = await db
    .insert(events)
    .values({
      sourceId: raw.sourceId,
      source: raw.source,
      title: raw.title,
      description: raw.description,
      descriptionHtml: raw.descriptionHtml,
      startTime: raw.startTime,
      endTime: raw.endTime,
      allDay: raw.allDay,
      locationName: raw.locationName,
      room: raw.room,
      address: raw.address,
      latitude: raw.latitude,
      longitude: raw.longitude,
      experience: raw.experience,
      url: raw.url,
      imageUrl: raw.imageUrl,
      isFree: raw.isFree,
      ticketUrl: raw.ticketUrl,
      ticketCost: raw.ticketCost,
      tags: raw.tags,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [events.source, events.sourceId],
      set: {
        title: sql`excluded.title`,
        description: sql`excluded.description`,
        descriptionHtml: sql`excluded.description_html`,
        startTime: sql`excluded.start_time`,
        endTime: sql`excluded.end_time`,
        allDay: sql`excluded.all_day`,
        locationName: sql`excluded.location_name`,
        room: sql`excluded.room`,
        address: sql`excluded.address`,
        latitude: sql`excluded.latitude`,
        longitude: sql`excluded.longitude`,
        experience: sql`excluded.experience`,
        url: sql`excluded.url`,
        imageUrl: sql`excluded.image_url`,
        isFree: sql`excluded.is_free`,
        ticketUrl: sql`excluded.ticket_url`,
        ticketCost: sql`excluded.ticket_cost`,
        tags: sql`excluded.tags`,
        updatedAt: new Date(),
      },
    })
    .returning({ id: events.id, createdAt: events.createdAt });

  const row = result[0];
  if (!row) return null;

  const isNew =
    new Date().getTime() - new Date(row.createdAt!).getTime() < 5000;

  // Upsert categories: delete old ones and insert fresh
  if (raw.categories.length > 0) {
    await db
      .delete(eventCategories)
      .where(eq(eventCategories.eventId, row.id));

    await db.insert(eventCategories).values(
      raw.categories.map((cat) => ({
        eventId: row.id,
        categoryType: cat.type,
        categoryName: cat.name,
        categoryId: cat.id ?? null,
      }))
    );
  }

  return isNew ? "created" : "updated";
}

/**
 * Upserts a batch of normalized events into the database.
 * Uses ON CONFLICT (source, source_id) DO UPDATE for idempotent ingestion.
 * Processes in batches with per-event error handling and retries.
 */
export async function upsertEvents(
  rawEvents: RawEvent[],
  source: string
): Promise<Pick<IngestResult, "eventsCreated" | "eventsUpdated">> {
  let created = 0;
  let updated = 0;
  let errors = 0;

  for (let i = 0; i < rawEvents.length; i += BATCH_SIZE) {
    const batch = rawEvents.slice(i, i + BATCH_SIZE);

    for (const raw of batch) {
      let lastErr: unknown;
      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
          const result = await upsertSingleEvent(raw);
          if (result === "created") created++;
          else if (result === "updated") updated++;
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          if (attempt < MAX_RETRIES) {
            await sleep(1000 * (attempt + 1));
          }
        }
      }
      if (lastErr) {
        errors++;
        console.error(
          `[upsert] Failed ${source}/${raw.sourceId}: ${lastErr instanceof Error ? lastErr.message.slice(0, 100) : String(lastErr).slice(0, 100)}`
        );
      }
    }

    // Brief pause between batches to avoid connection pressure
    if (i + BATCH_SIZE < rawEvents.length) {
      await sleep(100);
    }
  }

  if (errors > 0) {
    console.warn(`[upsert] ${source}: ${errors} events failed out of ${rawEvents.length}`);
  }

  return { eventsCreated: created, eventsUpdated: updated };
}
