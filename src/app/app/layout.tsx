import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { LiveProvider } from "@/components/app/live-provider";
import { ProtectedRoute } from "@/components/auth/guards";
import { SessionGate } from "@/components/auth/session-states";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

const OUTLET_ROLES = ["owner", "manager", "waiter", "chef"] as const;

export default function OutletAppLayout({ children }: LayoutProps<"/app">) {
  return (
    // The URL is only known at request time; stream the app in behind a loader.
    <Suspense fallback={<SessionGate status="loading" />}>
      <ProtectedRoute roles={OUTLET_ROLES}>
        <LiveProvider>
          <AppShell>{children}</AppShell>
        </LiveProvider>
      </ProtectedRoute>
    </Suspense>
  );
}
