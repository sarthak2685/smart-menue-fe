"use client";

import { Lock, PauseCircle, WifiOff } from "lucide-react";
import { useAuth, type AuthStatus } from "./auth-provider";
import { Button, LinkButton } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Logo } from "@/components/brand";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-paper px-6 text-center">
      {children}
    </div>
  );
}

export function SessionGate({ status }: { status: AuthStatus }) {
  const { logout } = useAuth();
  if (status === "suspended") {
    return (
      <Frame>
        <PauseCircle className="size-10 text-chili-600" />
        <div className="max-w-md">
          <h1 className="font-display text-[28px] font-extrabold tracking-[-0.03em]">This outlet is suspended</h1>
          <p className="mt-2 text-sm text-ink-muted">
            The platform team has paused this outlet, so its dashboards and guest menus are closed. Contact them to
            reactivate it.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void logout()}>
          Sign out
        </Button>
      </Frame>
    );
  }
  if (status === "offline") {
    return (
      <Frame>
        <WifiOff className="size-10 text-ink-subtle" />
        <div className="max-w-md">
          <h1 className="font-display text-[28px] font-extrabold tracking-[-0.03em]">Can’t reach Smart Menu</h1>
          <p className="mt-2 text-sm text-ink-muted">Check the connection and reload the page.</p>
        </div>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </Frame>
    );
  }
  return (
    <Frame>
      <Logo className="h-7 opacity-80" />
      <Spinner className="size-6 text-leaf-700" label="Checking your session" />
    </Frame>
  );
}

export function Forbidden({ home, reason }: { home: string; reason?: string }) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-chili-50 text-chili-600">
        <Lock className="size-6" />
      </div>
      <div className="max-w-md">
        <p className="tabular text-sm font-medium text-chili-600">403</p>
        <h1 className="font-display mt-1 text-[28px] font-extrabold tracking-[-0.03em]">You don’t have access to this page</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {reason ?? "Your role can’t open this page."} If you need it, talk to your outlet’s owner or manager.
        </p>
      </div>
      <LinkButton href={home} variant="secondary">
        Go to your dashboard
      </LinkButton>
    </div>
  );
}
