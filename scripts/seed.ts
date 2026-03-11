/**
 * Seed script — runs all ingestors once to populate the database.
 * Usage: npm run seed (requires .env.local with DATABASE_URL)
 */
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { runAllIngestors } from "../src/lib/ingestion/registry";

async function main() {
  console.log("Starting seed...\n");

  const result = await runAllIngestors();

  console.log("\n=== Seed Complete ===");
  console.log(`Total events found:   ${result.totalFound}`);
  console.log(`Total events created: ${result.totalCreated}`);
  console.log(`Total events updated: ${result.totalUpdated}`);

  if (result.failedSources.length > 0) {
    console.log(`Failed sources: ${result.failedSources.join(", ")}`);
  }

  console.log("\nPer-source breakdown:");
  for (const r of result.results) {
    const status = r.errors.length === 0 ? "OK" : "ERRORS";
    console.log(
      `  ${r.source.padEnd(15)} found=${r.eventsFound} created=${r.eventsCreated} updated=${r.eventsUpdated} [${status}]`
    );
    if (r.errors.length > 0) {
      for (const e of r.errors) {
        console.log(`    -> ${e}`);
      }
    }
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
