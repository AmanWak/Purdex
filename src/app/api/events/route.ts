import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { events, eventCategories } from "@/lib/db/schema";
import { sql, eq, and, gte, lte, inArray } from "drizzle-orm";
import { clamp } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  const page = clamp(parseInt(params.get("page") ?? "1"), 1, 1000);
  const limit = clamp(parseInt(params.get("limit") ?? "20"), 1, 100);
  const offset = (page - 1) * limit;

  const conditions = [];

  // Full-text search
  const q = params.get("q")?.trim();
  if (q) {
    conditions.push(
      sql`to_tsvector('english', coalesce(${events.title}, '') || ' ' || coalesce(${events.description}, '')) @@ plainto_tsquery('english', ${q})`
    );
  }

  // Source filter
  const source = params.get("source");
  if (source) {
    conditions.push(eq(events.source, source));
  }

  // Experience filter
  const experience = params.get("experience");
  if (experience && ["inperson", "virtual", "hybrid"].includes(experience)) {
    conditions.push(eq(events.experience, experience));
  }

  // Date range
  const startDate = params.get("startDate");
  if (startDate) {
    conditions.push(gte(events.startTime, new Date(startDate)));
  }

  const endDate = params.get("endDate");
  if (endDate) {
    conditions.push(lte(events.startTime, new Date(endDate)));
  }

  // Free/paid
  const free = params.get("free");
  if (free === "true") {
    conditions.push(eq(events.isFree, true));
  }

  // Default date range
  if (!startDate) {
    conditions.push(gte(events.startTime, new Date("2026-03-01")));
  }
  if (!endDate) {
    conditions.push(lte(events.startTime, new Date("2026-04-01")));
  }

  // Category filter (event_type) — uses EXISTS subquery
  const category = params.get("category");
  if (category) {
    conditions.push(
      sql`EXISTS (
        SELECT 1 FROM ${eventCategories}
        WHERE ${eventCategories.eventId} = ${events.id}
          AND ${eventCategories.categoryType} = 'event_type'
          AND ${eventCategories.categoryName} = ${category}
      )`
    );
  }

  // Topic filter — uses EXISTS subquery
  const department = params.get("department");
  if (department) {
    conditions.push(
      sql`EXISTS (
        SELECT 1 FROM ${eventCategories}
        WHERE ${eventCategories.eventId} = ${events.id}
          AND ${eventCategories.categoryType} = 'topic'
          AND ${eventCategories.categoryName} = ${department}
      )`
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  try {
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(events)
      .where(where);

    const total = countResult?.count ?? 0;

    const rows = await db
      .select()
      .from(events)
      .where(where)
      .orderBy(events.startTime)
      .limit(limit)
      .offset(offset);

    // Fetch categories for the returned events
    const eventIds = rows.map((r) => r.id);
    let categoriesMap: Record<string, { type: string; name: string }[]> = {};

    if (eventIds.length > 0) {
      const cats = await db
        .select()
        .from(eventCategories)
        .where(inArray(eventCategories.eventId, eventIds));

      categoriesMap = cats.reduce(
        (acc, cat) => {
          if (!acc[cat.eventId]) acc[cat.eventId] = [];
          acc[cat.eventId].push({
            type: cat.categoryType,
            name: cat.categoryName,
          });
          return acc;
        },
        {} as Record<string, { type: string; name: string }[]>
      );
    }

    const eventsList = rows.map((row) => ({
      id: row.id,
      sourceId: row.sourceId,
      source: row.source,
      title: row.title,
      description: row.description,
      descriptionHtml: row.descriptionHtml,
      startTime: row.startTime.toISOString(),
      endTime: row.endTime?.toISOString() ?? null,
      allDay: row.allDay,
      locationName: row.locationName,
      room: row.room,
      address: row.address,
      latitude: row.latitude,
      longitude: row.longitude,
      experience: row.experience,
      url: row.url,
      imageUrl: row.imageUrl,
      isFree: row.isFree,
      ticketUrl: row.ticketUrl,
      ticketCost: row.ticketCost,
      tags: row.tags,
      categories: categoriesMap[row.id] ?? [],
    }));

    return NextResponse.json({
      events: eventsList,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("[api/events] Error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
