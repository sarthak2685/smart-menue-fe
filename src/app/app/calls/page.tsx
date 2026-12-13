"use client";

import { CallsList } from "@/components/app/calls-list";
import { useAuth } from "@/components/auth/auth-provider";
import { RequirePermission } from "@/components/auth/guards";
import { Card, PageHeader } from "@/components/ui/data";

export default function CallsPage() {
  const { role } = useAuth();
  return (
    <RequirePermission capability="requests.handle">
      <PageHeader
        title="Guest calls"
        description={
          role === "waiter"
            ? "Calls from your tables. Unanswered calls move to the manager automatically."
            : "Calls go to the table’s waiter first. If nobody accepts in time, or the waiter is offline, they escalate to managers and then owners."
        }
      />
      <Card>
        <CallsList />
      </Card>
    </RequirePermission>
  );
}
