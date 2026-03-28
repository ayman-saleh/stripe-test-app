// Simulated database for the sample app

export interface User {
  id: string;
  email: string;
  name: string;
  plan: "free" | "pro";
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  createdAt: Date;
}

const users: User[] = [
  {
    id: "user_1",
    email: "alice@example.com",
    name: "Alice",
    plan: "free",
    createdAt: new Date("2024-01-15"),
  },
];

export function getUser(id: string): User | undefined {
  return users.find((u) => u.id === id);
}

export function getUserByEmail(email: string): User | undefined {
  return users.find((u) => u.email === email);
}

export function upgradeUser(id: string, plan: "free" | "pro"): User | undefined {
  const user = users.find((u) => u.id === id);
  if (user) user.plan = plan;
  return user;
}

export function updateUserStripeInfo(
  id: string,
  data: { stripeCustomerId?: string; stripeSubscriptionId?: string }
): User | undefined {
  const user = users.find((u) => u.id === id);
  if (user) {
    if (data.stripeCustomerId) user.stripeCustomerId = data.stripeCustomerId;
    if (data.stripeSubscriptionId) user.stripeSubscriptionId = data.stripeSubscriptionId;
  }
  return user;
}