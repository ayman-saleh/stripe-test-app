export default function CancelPage() {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "2rem", textAlign: "center" }}>
      <h1>Subscription Cancelled</h1>
      <p>No worries! You can upgrade to Pro anytime.</p>
      
      <div style={{ marginTop: "2rem", padding: "1rem", backgroundColor: "#fff8f0", borderRadius: 8 }}>
        <h2>Need Help?</h2>
        <p>If you have any questions about our plans or pricing, feel free to contact our support team.</p>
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
          Back to Home
        </button>
      </div>
    </main>
  );
}