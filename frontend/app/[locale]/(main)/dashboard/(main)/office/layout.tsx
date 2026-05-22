"use client";

import { SubscriptionGuard } from "@/components/dashboard/subscription-guard";

export default function OfficeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SubscriptionGuard>{children}</SubscriptionGuard>;
}
