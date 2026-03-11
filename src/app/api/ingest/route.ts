import { NextRequest, NextResponse } from "next/server";
import { runAllIngestors } from "@/lib/ingestion/registry";

export const maxDuration = 300; // 5 min timeout for Vercel

export async function POST(request: NextRequest) {
  // Verify CRON_SECRET
  const authHeader = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runAllIngestors();
    return NextResponse.json(result);
  } catch (err) {
    console.error("[api/ingest] Error:", err);
    return NextResponse.json(
      { error: "Ingestion failed" },
      { status: 500 }
    );
  }
}
