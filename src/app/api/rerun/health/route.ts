import { NextResponse } from "next/server";
import { rerunClient } from "@/lib/rerun";

export async function GET() {
  try {
    const health = await rerunClient.healthCheck();
    return NextResponse.json({
      status: "ok",
      rerunService: health,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Rerun health check failed:", error);
    return NextResponse.json(
      {
        status: "error",
        rerunService: { status: "unavailable" },
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString()
      },
      { status: 503 }
    );
  }
}