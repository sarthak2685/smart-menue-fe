"use client";

import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useLiveState } from "@/components/app/live-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { errorMessage } from "./api-client";
import {
  activityApi,
  billingApi,
  catalogApi,
  floorApi,
  kitchenApi,
  loyaltyApi,
  offersApi,
  outletApi,
  qk,
  reportsApi,
  requestsApi,
  sessionsApi,
} from "./endpoints";
import type { Capability } from "./permissions";

/**
 * Poll faster when the live socket is down, so screens like the kitchen board
 * keep moving even without websockets.
 */
function useLiveInterval(fast = 6000, slow = 45_000) {
  const live = useLiveState();
  return live === "live" ? slow : fast;
}

/** Only fetch what the current role may read; avoids pointless 403s. */
function useAllowed(capability: Capability) {
  return useAuth().can(capability);
}

export const useCatalog = () => useQuery({ queryKey: qk.catalog, queryFn: catalogApi.list, enabled: useAllowed("menu.view") });
export const useSections = () => useQuery({ queryKey: qk.sections, queryFn: floorApi.sections, enabled: useAllowed("floor.view") });
export const useTables = () => useQuery({ queryKey: qk.tables, queryFn: floorApi.tables, enabled: useAllowed("floor.view") });
export const useShift = () => useQuery({ queryKey: qk.shift, queryFn: floorApi.shift, enabled: useAllowed("shift.view") });
export const useStaff = () => useQuery({ queryKey: qk.staff, queryFn: outletApi.staff, enabled: useAllowed("staff.view") });
export const useOutlet = () => useQuery({ queryKey: qk.outlet, queryFn: outletApi.current });
export const useOffers = () => useQuery({ queryKey: qk.offers, queryFn: offersApi.list, enabled: useAllowed("offers.manage") });
export const useLoyalty = () => useQuery({ queryKey: qk.loyalty, queryFn: loyaltyApi.accounts, enabled: useAllowed("loyalty.manage") });
export const useInvoices = () => useQuery({ queryKey: qk.invoices, queryFn: billingApi.invoices, enabled: useAllowed("billing.view") });
export const usePayments = () => useQuery({ queryKey: qk.payments, queryFn: billingApi.payments, enabled: useAllowed("payments.record") });
export const useAudit = () => useQuery({ queryKey: qk.audit, queryFn: activityApi.audit, enabled: useAllowed("activity.view") });
export const useNotifications = () =>
  useQuery({ queryKey: qk.notifications, queryFn: activityApi.notifications, enabled: useAllowed("activity.view") });

export function useSessions() {
  return useQuery({
    queryKey: qk.sessions,
    queryFn: sessionsApi.list,
    enabled: useAllowed("orders.view"),
    refetchInterval: useLiveInterval(10_000, 45_000),
  });
}

export function useTickets() {
  return useQuery({
    queryKey: qk.tickets,
    queryFn: kitchenApi.list,
    enabled: useAllowed("kitchen.view"),
    refetchInterval: useLiveInterval(5000, 30_000),
  });
}

export function useRequests() {
  return useQuery({
    queryKey: qk.requests,
    queryFn: requestsApi.list,
    enabled: useAllowed("requests.handle"),
    refetchInterval: useLiveInterval(5000, 30_000),
  });
}

export function useLiveCounts() {
  return useQuery({
    queryKey: qk.live,
    queryFn: reportsApi.live,
    enabled: useAllowed("dashboard.outlet"),
    refetchInterval: useLiveInterval(10_000, 30_000),
  });
}

export function useOverview(from?: string, to?: string) {
  return useQuery({
    queryKey: qk.overview(from, to),
    queryFn: () => reportsApi.overview(from, to),
    enabled: useAllowed("reports.view"),
  });
}

/**
 * A mutation with the app's standard feedback: success toast, error toast,
 * and invalidation of the lists it affects.
 */
export function useAction<TArgs, TResult>(
  fn: (args: TArgs) => Promise<TResult>,
  {
    success,
    invalidate = [],
    onSuccess,
  }: {
    success?: string | ((result: TResult, args: TArgs) => string);
    invalidate?: QueryKey[];
    onSuccess?: (result: TResult, args: TArgs) => void;
  } = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (result, args) => {
      invalidate.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
      if (success) toast.success(typeof success === "function" ? success(result, args) : success);
      onSuccess?.(result, args);
    },
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
}
