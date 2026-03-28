"use client";

import { useState } from "react";
import { PRICE_IDS } from "@/lib/stripe";

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(false);

  const handleUpgrade = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: "user_1", // In a real app, this would come from authentication
          priceId: PRICE_IDS.PRO_MONTHLY,
        }),
      });

      const data = await response.json();

      if (response.ok && data.url) {
        window.location.href = data.url;
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      console.error("Error:", error);
      alert("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "2rem" }}>
      <h1>My SaaS App</h1>
      <p>Welcome to our platform. Payments are now integrated with Stripe!</p>

      <section style={{ marginTop: "2rem" }}>
        <h2>Features</h2>
        <ul>
          <li>User authentication (done)</li>
          <li>Dashboard (done)</li>
          <li>Billing & payments (✅ Stripe integrated)</li>
          <li>Subscription management (✅ Stripe integrated)</li>
        </ul>
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Pricing</h2>
        <div style={{ display: "flex", gap: "1rem" }}>
          <div style={{ border: "1px solid #ccc", padding: "1rem", borderRadius: 8, flex: 1 }}>
            <h3>Free</h3>
            <p>$0/month</p>
            <p>5 projects</p>
            <button
              style={{
                padding: "0.5rem 1rem",
                backgroundColor: "#f5f5f5",
                border: "1px solid #ccc",
                borderRadius: 4,
                cursor: "not-allowed",
                width: "100%",
              }}
              disabled
            >
              Current Plan
            </button>
          </div>
          <div style={{ border: "1px solid #ccc", padding: "1rem", borderRadius: 8, flex: 1 }}>
            <h3>Pro</h3>
            <p>$29/month</p>
            <p>Unlimited projects</p>
            <button
              onClick={handleUpgrade}
              disabled={isLoading}
              style={{
                padding: "0.5rem 1rem",
                backgroundColor: isLoading ? "#ccc" : "#007cba",
                color: "white",
                border: "none",
                borderRadius: 4,
                cursor: isLoading ? "not-allowed" : "pointer",
                width: "100%",
              }}
            >
              {isLoading ? "Loading..." : "Upgrade to Pro"}
            </button>
          </div>
        </div>
      </section>

      <section style={{ marginTop: "2rem", fontSize: "0.9em", color: "#666" }}>
        <h3>Integration Notes:</h3>
        <ul>
          <li>✅ Stripe Checkout integration for subscriptions</li>
          <li>✅ Webhook handling for subscription events</li>
          <li>✅ Secure API key management</li>
          <li>✅ Error handling and validation</li>
          <li>⚠️ Remember to set up your Stripe webhook endpoint in the dashboard</li>
          <li>⚠️ Update the PRICE_IDS in stripe.ts with your actual price IDs</li>
        </ul>
      </section>
    </main>
  );
}