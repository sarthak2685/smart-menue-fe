"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import toast from "react-hot-toast";
import { ApiError, onSessionExpired } from "@/lib/api-client";
import { authApi, qk } from "@/lib/endpoints";
import { can, type Capability } from "@/lib/permissions";
import type { Me, Role } from "@/lib/types";

export type AuthStatus = "loading" | "authenticated" | "anonymous" | "suspended" | "offline";

interface AuthContextValue {
  status: AuthStatus;
  me: Me | null;
  role: Role | null;
  /** Re-read the signed-in identity from the API (after login/select/signup). */
  reload: () => Promise<Me | null>;
  logout: () => Promise<void>;
  can: (capability: Capability) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchMe(): Promise<Me | null> {
  try {
    return await authApi.me();
  } catch (error) {
    // Not signed in is a normal state, not an error.
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const query = useQuery({
    queryKey: qk.me,
    queryFn: fetchMe,
    retry: false,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: true,
  });

  const me = query.data ?? null;
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (me) wasSignedIn.current = true;
  }, [me]);

  // A refresh failed somewhere: the session is over. Clear everything cached
  // for this user and send them to sign in, keeping where they were.
  useEffect(() => {
    return onSessionExpired(() => {
      if (!wasSignedIn.current) return;
      wasSignedIn.current = false;
      queryClient.clear();
      queryClient.setQueryData(qk.me, null);
      toast.error("Your session ended. Sign in again to continue.", { id: "session-expired" });
      const next = window.location.pathname + window.location.search;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    });
  }, [queryClient, router]);

  let status: AuthStatus;
  if (query.isPending) status = "loading";
  else if (query.error instanceof ApiError && query.error.status === 403) status = "suspended";
  else if (query.error) status = "offline";
  else status = me ? "authenticated" : "anonymous";

  const reload = useCallback(async () => {
    const fresh = await fetchMe();
    queryClient.setQueryData(qk.me, fresh);
    return fresh;
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      wasSignedIn.current = false;
      queryClient.clear();
      queryClient.setQueryData(qk.me, null);
      router.replace("/login");
      if (window.location.pathname !== "/login") toast.success("Signed out");
    }
  }, [queryClient, router]);

  const value = useMemo<AuthContextValue>(() => {
    const role = me?.membership.role ?? null;
    return { status, me, role, reload, logout, can: (capability) => can(role, capability) };
  }, [status, me, reload, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}

export function usePermissions() {
  const { role, can } = useAuth();
  return { role, can };
}
