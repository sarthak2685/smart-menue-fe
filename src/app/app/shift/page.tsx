"use client";

import { Clock4, Play, Square, UserRound } from "lucide-react";
import { useState } from "react";
import { RequirePermission } from "@/components/auth/guards";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardHeader, EmptyState, ErrorState, ListSkeleton, PageHeader } from "@/components/ui/data";
import { Select } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/overlay";
import { floorApi, qk } from "@/lib/endpoints";
import { dateTime, elapsed } from "@/lib/format";
import { useAction, useSections, useShift, useStaff } from "@/lib/queries";

export default function ShiftPage() {
  return (
    <RequirePermission capability="shift.manage">
      <ShiftManager />
    </RequirePermission>
  );
}

function ShiftManager() {
  const shift = useShift();
  const sections = useSections();
  const staff = useStaff();
  const [ending, setEnding] = useState(false);
  const invalidate = [qk.shift, qk.tables, qk.sessions];

  const start = useAction(() => floorApi.startShift(), { success: "Shift started", invalidate });
  const end = useAction(() => floorApi.endShift(), {
    success: "Shift ended. Section assignments cleared.",
    invalidate,
    onSuccess: () => setEnding(false),
  });
  const assign = useAction(floorApi.assign, {
    success: "Waiter assigned",
    invalidate,
  });

  const waiters = (staff.data ?? []).filter((member) => member.role === "waiter");
  const running = Boolean(shift.data?.id);
  const assigned = (sectionId: string) => shift.data?.assignments.find((row) => row.sectionId === sectionId)?.waiterId ?? "";

  return (
    <>
      <PageHeader
        title="Shift"
        description="Start a shift, then put a waiter on each section. Waiters see only their sections’ tables, tickets and calls."
        actions={
          running ? (
            <Button variant="secondary" icon={<Square className="size-3.5" />} onClick={() => setEnding(true)}>
              End shift
            </Button>
          ) : (
            <Button icon={<Play className="size-3.5" />} loading={start.isPending} onClick={() => start.mutate(undefined)} disabled={shift.isPending}>
              Start shift
            </Button>
          )
        }
      />

      {shift.isPending ? (
        <Card>
          <ListSkeleton rows={3} />
        </Card>
      ) : shift.isError ? (
        <Card>
          <ErrorState error={shift.error} onRetry={() => void shift.refetch()} />
        </Card>
      ) : !running ? (
        <Card>
          <EmptyState
            icon={<Clock4 className="size-5" />}
            title="No shift running"
            description="Without a shift, guest calls skip waiters and go straight to managers."
            action={
              <Button icon={<Play className="size-3.5" />} loading={start.isPending} onClick={() => start.mutate(undefined)}>
                Start shift
              </Button>
            }
          />
        </Card>
      ) : (
        <Card>
          <CardHeader
            title="Section assignments"
            description={`Running since ${dateTime(shift.data.startedAt)} (${elapsed(shift.data.startedAt)})`}
            action={<Badge tone="leaf">Running</Badge>}
          />
          {(sections.data ?? []).length === 0 ? (
            <EmptyState title="No sections yet" description="Add sections and tables in Tables & QR first." />
          ) : waiters.length === 0 ? (
            <EmptyState
              icon={<UserRound className="size-5" />}
              title="No waiters on the team"
              description="Add waiter accounts in Staff, then assign them here."
            />
          ) : (
            <ul className="divide-y divide-line">
              {(sections.data ?? []).map((section) => (
                <li key={section.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm font-medium">{section.name}</span>
                  <div className="sm:w-64">
                    <Select
                      aria-label={`Waiter for ${section.name}`}
                      value={assigned(section.id)}
                      disabled={assign.isPending}
                      onChange={(event) => {
                        if (event.target.value) assign.mutate({ sectionId: section.id, waiterId: event.target.value });
                      }}
                    >
                      <option value="" disabled>
                        No waiter assigned
                      </option>
                      {waiters.map((waiter) => (
                        <option key={waiter.userId} value={waiter.userId}>
                          {waiter.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      <ConfirmDialog
        open={ending}
        onClose={() => setEnding(false)}
        title="End this shift?"
        description="All section assignments end. Waiters stop seeing tables until the next shift starts, and calls go to managers."
        confirmLabel="End shift"
        pending={end.isPending}
        onConfirm={() => end.mutate(undefined)}
      />
    </>
  );
}
