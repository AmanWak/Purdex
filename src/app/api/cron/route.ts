import { NextRequest, NextResponse } from "next/server";
import { runAllIngestors } from "@/lib/ingestion/registry";

export const maxDuration = 300;

export async function GET(request: NextRequest) {
  // Vercel cron sends this header automatically
  const authHeader = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    console.log("[cron] Starting scheduled ingestion...");
    const result = await runAllIngestors();
    console.log(
      `[cron] Done — found=${result.totalFound} created=${result.totalCreated} updated=${result.totalUpdated} failed=${result.failedSources.length}`
    );
    return NextResponse.json(result);
  } catch (err) {
    console.error("[cron] Fatal error:", err);
    return NextResponse.json(
      { error: "Cron ingestion failed" },
      { status: 500 }
    );
  }
}
