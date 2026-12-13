"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "@/components/auth/auth-provider";
import { authApi, qk } from "@/lib/endpoints";
import { REQUEST_LABEL } from "@/lib/format";
import type { KitchenTicket, ServiceRequest } from "@/lib/types";

type LiveState = "connecting" | "live" | "offline";
const LiveContext = createContext<LiveState>("offline");
export const useLiveState = () => useContext(LiveContext);

/**
 * Keeps one Socket.io connection per signed-in staff session. The API puts the
 * socket in rooms by role (kitchen, managers, owners, a waiter's own room) from
 * the httpOnly access cookie, so events here are already scoped server-side.
 * Waiters must stay connected: the API routes guest calls to online waiters and
 * escalates to the manager when they are offline.
 */
export function LiveProvider({ children }: { children: React.ReactNode }) {
  const { me, role } = useAuth();
  const queryClient = useQueryClient();
  const [state, setState] = useState<LiveState>("connecting");
  const socketRef = useRef<Socket | null>(null);
  const outletId = me?.membership.outletId;

  useEffect(() => {
    if (!outletId) return;
    const url = process.env.NEXT_PUBLIC_SOCKET_URL || undefined;
    const socket = io(url, {
      withCredentials: true,
      auth: { kind: "staff" },
      transports: ["websocket", "polling"],
      reconnectionDelay: 1500,
      reconnectionDelayMax: 10_000,
    });
    socketRef.current = socket;

    const invalidate = (...keys: readonly (readonly unknown[])[]) =>
      keys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));

    socket.on("connect", () => setState("live"));
    socket.on("connect_error", () => setState("offline"));
    socket.on("disconnect", (reason) => {
      setState("offline");
      // The API drops sockets whose access cookie has expired. Renew the
      // session (me refreshes on 401), then reconnect.
      if (reason === "io server disconnect") {
        void authApi
          .me()
          .then(() => socket.connect())
          .catch(() => undefined);
      }
    });

    socket.on("ring", (request: ServiceRequest) => {
      invalidate(qk.requests, qk.live);
      const escalated = request.status === "escalated_manager" || request.status === "escalated_owner";
      toast(`${request.tableName}: ${REQUEST_LABEL[request.type]}${escalated ? " (escalated)" : ""}`, {
        icon: "🔔",
        id: `ring-${request.id}-${request.status}`,
        duration: 8000,
      });
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([120, 60, 120]);
    });
    socket.on("request.updated", () => invalidate(qk.requests, qk.live));
    socket.on("ticket.created", (payload: { tableName?: string }) => {
      invalidate(qk.tickets, qk.sessions, qk.live);
      if (role === "chef" && payload?.tableName) {
        toast(`New ticket for ${payload.tableName}`, { icon: "🧾", id: `kot-${payload.tableName}-${Date.now()}` });
      }
    });
    socket.on("ticket.updated", (ticket: Partial<KitchenTicket>) => {
      invalidate(qk.tickets, qk.sessions, qk.live);
      if (role === "waiter" && ticket?.status === "ready") {
        toast(`${ticket.tableName} is ready to pick up`, { icon: "🍛", id: `ready-${ticket.id}` });
      }
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [outletId, role, queryClient]);

  return <LiveContext.Provider value={outletId ? state : "offline"}>{children}</LiveContext.Provider>;
}
