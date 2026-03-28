export default function HomePage() {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "2rem" }}>
      <h1>My SaaS App</h1>
      <p>Welcome to our platform. We need to add payments!</p>

      <section style={{ marginTop: "2rem" }}>
        <h2>Features</h2>
        <ul>
          <li>User authentication (done)</li>
          <li>Dashboard (done)</li>
          <li>Billing & payments (TODO - need Stripe)</li>
          <li>Subscription management (TODO - need Stripe)</li>
        </ul>
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Pricing</h2>
        <div style={{ display: "flex", gap: "1rem" }}>
          <div style={{ border: "1px solid #ccc", padding: "1rem", borderRadius: 8, flex: 1 }}>
            <h3>Free</h3>
            <p>$0/month</p>
            <p>5 projects</p>
          </div>
          <div style={{ border: "1px solid #ccc", padding: "1rem", borderRadius: 8, flex: 1 }}>
            <h3>Pro</h3>
            <p>$29/month</p>
            <p>Unlimited projects</p>
          </div>
        </div>
      </section>
    </main>
  );
}
