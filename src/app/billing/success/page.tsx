"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function SuccessPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // In a real app, you might verify the session with your backend
    setIsLoading(false);
  }, [sessionId]);

  if (isLoading) {
    return (
      <main style={{ maxWidth: 640, margin: "0 auto", padding: "2rem", textAlign: "center" }}>
        <h1>Processing...</h1>
        <p>Please wait while we confirm your subscription.</p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "2rem", textAlign: "center" }}>
      <h1>🎉 Welcome to Pro!</h1>
      <p>Your subscription has been successfully activated.</p>
      
      <div style={{ marginTop: "2rem", padding: "1rem", backgroundColor: "#f0f8f0", borderRadius: 8 }}>
        <h2>What's Next?</h2>
        <ul style={{ textAlign: "left", maxWidth: 300, margin: "0 auto" }}>
          <li>Access unlimited projects</li>
          <li>Priority support</li>
          <li>Advanced features</li>
        </ul>
      </div>

      <div style={{ marginTop: "2rem" }}>
        <button
          onClick={() => window.location.href = "/"}
          style={{
            padding: "0.75rem 1.5rem",
            backgroundColor: "#007cba",
            color: "white",
            border: "none",
            borderRadius: 4,
            cursor: "pointer",
            fontSize: "1rem",
          }}
        >
          Go to Dashboard
        </button>
      </div>

      {sessionId && (
        <p style={{ marginTop: "1rem", fontSize: "0.9em", color: "#666" }}>
          Session ID: {sessionId}
        </p>
      )}
    </main>
  );
}