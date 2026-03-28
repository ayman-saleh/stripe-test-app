import { NextResponse } from "next/server";
import { rerunClient } from "@/lib/rerun";

export async function GET() {
  try {
    const recordings = await rerunClient.listRecordings();
    return NextResponse.json({
      recordings,
      count: recordings.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Failed to list recordings:", error);
    return NextResponse.json(
      {
        error: "Failed to list recordings",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { appName, spawnViewer = true, saveToFile = true, fileName } = body;

    if (!appName) {
      return NextResponse.json(
        { error: "appName is required" },
        { status: 400 }
      );
    }

    const result = await rerunClient.initRecording(appName, {
      spawnViewer,
      saveToFile,
      fileName
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to initialize recording:", error);
    return NextResponse.json(
      {
        error: "Failed to initialize recording",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}