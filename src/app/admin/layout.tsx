import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { ProtectedRoute } from "@/components/auth/guards";
import { SessionGate } from "@/components/auth/session-states";

export const metadata: Metadata = {
  title: "Platform",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    // The URL is only known at request time; stream the app in behind a loader.
    <Suspense fallback={<SessionGate status="loading" />}>
      <ProtectedRoute roles={["superadmin"]}>
        <AppShell>{children}</AppShell>
      </ProtectedRoute>
    </Suspense>
  );
}
