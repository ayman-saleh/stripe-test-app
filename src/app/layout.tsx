export const metadata = {
  title: "My SaaS App",
  description: "A sample SaaS app that needs Stripe integration",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
