import { db } from "@/lib/db";
import { scrapeLogs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import type { IngestResult } from "./types";

/** Create a "running" log entry. Returns the log ID. */
export async function startLog(source: string): Promise<number> {
  const [row] = await db
    .insert(scrapeLogs)
    .values({ source, status: "running" })
    .returning({ id: scrapeLogs.id });
  return row.id;
}

/** Mark a log entry as completed (success, error, or partial). */
export async function finishLog(
  logId: number,
  result: IngestResult
): Promise<void> {
  const status =
    result.errors.length === 0
      ? "success"
      : result.eventsFound > 0
        ? "partial"
        : "error";

  await db
    .update(scrapeLogs)
    .set({
      completedAt: new Date(),
      eventsFound: result.eventsFound,
      eventsCreated: result.eventsCreated,
      eventsUpdated: result.eventsUpdated,
      status,
      errorMessage: result.errors.length > 0 ? result.errors.join("; ").slice(0, 1000) : null,
    })
    .where(eq(scrapeLogs.id, logId));
}
