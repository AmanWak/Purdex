import type { EventIngestor, IngestResult } from "./types";
import { startLog, finishLog } from "./logger";
import { localistIngestor } from "./localist";
import { agCollegeIngestor } from "./ag-college";
import { csDeptIngestor } from "./cs-dept";
import { polytechnicIngestor } from "./polytechnic";
import { pharmacyIngestor } from "./pharmacy";
import { datamineIngestor } from "./datamine";
import { boilerlinkIngestor } from "./boilerlink";
import { purdueInnovatesIngestor } from "./purdue-innovates";

/** All registered ingestors, run in order. Tier 1 first (most reliable). */
const ingestors: EventIngestor[] = [
  localistIngestor,       // Tier 1: Purdue central events API (17 departments)
  boilerlinkIngestor,     // Tier 1: ALL student org events (public API)
  datamineIngestor,       // Tier 2: The Data Mine (JSON-LD)
  purdueInnovatesIngestor,// Tier 2: Pitch competitions, Foundry (JSON-LD)
  agCollegeIngestor,      // Tier 2: Agriculture JSON feed
  csDeptIngestor,         // Tier 3: CS Dept announcements (HTML scrape)
  polytechnicIngestor,    // Tier 3: Polytechnic events (HTML scrape)
  pharmacyIngestor,       // Tier 3: Pharmacy events (HTML scrape)
];

export interface IngestionRunResult {
  results: IngestResult[];
  totalFound: number;
  totalCreated: number;
  totalUpdated: number;
  failedSources: string[];
}

/**
 * Run all ingestors sequentially. Each one is isolated — a failure
 * in one source does not block the others.
 */
export async function runAllIngestors(): Promise<IngestionRunResult> {
  const results: IngestResult[] = [];

  for (const ingestor of ingestors) {
    const logId = await startLog(ingestor.source);
    try {
      console.log(`[ingest] Starting: ${ingestor.name}`);
      const result = await ingestor.ingest();
      await finishLog(logId, result);
      results.push(result);
      console.log(
        `[ingest] ${ingestor.name}: found=${result.eventsFound} created=${result.eventsCreated} updated=${result.eventsUpdated} errors=${result.errors.length}`
      );
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      const failResult: IngestResult = {
        source: ingestor.source,
        eventsFound: 0,
        eventsCreated: 0,
        eventsUpdated: 0,
        errors: [errorMsg],
      };
      try { await finishLog(logId, failResult); } catch { /* log write failed */ }
      results.push(failResult);
      console.error(`[ingest] ${ingestor.name} FAILED: ${errorMsg}`);
    }
  }

  return {
    results,
    totalFound: results.reduce((s, r) => s + r.eventsFound, 0),
    totalCreated: results.reduce((s, r) => s + r.eventsCreated, 0),
    totalUpdated: results.reduce((s, r) => s + r.eventsUpdated, 0),
    failedSources: results
      .filter((r) => r.errors.length > 0 && r.eventsFound === 0)
      .map((r) => r.source),
  };
}
