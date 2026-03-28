import { NextRequest, NextResponse } from "next/server";
import { createCheckoutSession, PRICE_IDS } from "@/lib/stripe";
import { getUser } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const { userId, priceId } = await request.json();

    if (!userId || !priceId) {
      return NextResponse.json(
        { error: "Missing required fields: userId, priceId" },
        { status: 400 }
      );
    }

    // Validate user exists
    const user = getUser(userId);
    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Validate price ID
    if (!Object.values(PRICE_IDS).includes(priceId as any)) {
      return NextResponse.json(
        { error: "Invalid price ID" },
        { status: 400 }
      );
    }

    const session = await createCheckoutSession({
      priceId,
      userId,
      customerEmail: user.email,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}