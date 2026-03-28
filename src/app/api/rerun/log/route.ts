import { NextResponse } from "next/server";
import { rerunClient } from "@/lib/rerun";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, ...logData } = body;

    let result;

    switch (type) {
      case "image":
        result = await rerunClient.logImage(logData);
        break;
      case "points3d":
        result = await rerunClient.logPoints3D(logData);
        break;
      case "transform3d":
        result = await rerunClient.logTransform3D(logData);
        break;
      default:
        return NextResponse.json(
          { error: `Unsupported log type: ${type}` },
          { status: 400 }
        );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to log data to Rerun:", error);
    return NextResponse.json(
      {
        error: "Failed to log data",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}