import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  doublePrecision,
  serial,
  integer,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ── Events ──────────────────────────────────────────────────────────────────

export const events = pgTable(
  "events",
  {
    id: uuid("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    sourceId: text("source_id").notNull(),
    source: text("source").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    descriptionHtml: text("description_html"),
    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: timestamp("end_time", { withTimezone: true }),
    allDay: boolean("all_day").default(false),
    locationName: text("location_name"),
    room: text("room"),
    address: text("address"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    experience: text("experience"),
    url: text("url"),
    imageUrl: text("image_url"),
    isFree: boolean("is_free").default(true),
    ticketUrl: text("ticket_url"),
    ticketCost: text("ticket_cost"),
    tags: text("tags")
      .array()
      .default(sql`'{}'::text[]`),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [
    unique("unique_source_event").on(table.source, table.sourceId),
    index("events_start_time_idx").on(table.startTime),
    index("events_source_idx").on(table.source),
  ]
);

// ── Event Categories ────────────────────────────────────────────────────────

export const eventCategories = pgTable(
  "event_categories",
  {
    id: serial("id").primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    categoryType: text("category_type").notNull(),
    categoryName: text("category_name").notNull(),
    categoryId: text("category_id"),
  },
  (table) => [
    index("event_categories_lookup_idx").on(
      table.categoryType,
      table.categoryName
    ),
    index("event_categories_event_idx").on(table.eventId),
  ]
);

// ── Scrape Logs ─────────────────────────────────────────────────────────────

export const scrapeLogs = pgTable("scrape_logs", {
  id: serial("id").primaryKey(),
  source: text("source").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  eventsFound: integer("events_found").default(0),
  eventsCreated: integer("events_created").default(0),
  eventsUpdated: integer("events_updated").default(0),
  status: text("status"),
  errorMessage: text("error_message"),
});
