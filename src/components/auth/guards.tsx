"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Capability } from "@/lib/permissions";
import { canVisit, homeFor, safeNext } from "@/lib/permissions";
import type { Role } from "@/lib/types";
import { useAuth } from "./auth-provider";
import { Forbidden, SessionGate } from "./session-states";

/**
 * Protects a whole area (/app, /admin). Nothing inside renders until the API
 * has confirmed who the user is; the role comes from /auth/me, never from
 * anything the browser stored. Unknown or disallowed paths show 403.
 */
export function ProtectedRoute({ roles, children }: { roles: readonly Role[]; children: React.ReactNode }) {
  const { status, role } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "anonymous") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, router, pathname]);

  if (status !== "authenticated") return <SessionGate status={status} />;
  if (!role || !roles.includes(role)) {
    return <Forbidden home={homeFor(role)} reason="This area belongs to a different role." />;
  }
  if (!canVisit(role, pathname)) {
    return <Forbidden home={homeFor(role)} />;
  }
  return <>{children}</>;
}

/** Page-level check, in addition to the area guard. */
export function RequirePermission({ capability, children }: { capability: Capability; children: React.ReactNode }) {
  const { can, role } = useAuth();
  if (!can(capability)) return <Forbidden home={homeFor(role)} />;
  return <>{children}</>;
}

/** Render children only when the current role has the capability. */
export function CanAccess({
  capability,
  children,
  fallback = null,
}: {
  capability: Capability;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { can } = useAuth();
  return <>{can(capability) ? children : fallback}</>;
}

/** Keep signed-in people off the sign-in and sign-up pages. */
export function RedirectIfAuthenticated({ children, next }: { children: React.ReactNode; next?: string | null }) {
  const { status, role } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === "authenticated" && role) router.replace(safeNext(next, role));
  }, [status, role, router, next]);
  if (status === "authenticated") return <SessionGate status="loading" />;
  return <>{children}</>;
}
