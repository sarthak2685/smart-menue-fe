import { Logo } from "@/components/brand";
import { LinkButton } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-paper px-6 text-center">
      <Logo className="h-7" />
      <div className="max-w-md">
        <p className="tabular text-sm font-medium text-ink-subtle">404</p>
        <h1 className="font-display mt-1 text-[36px] font-extrabold tracking-[-0.03em]">This page doesn’t exist</h1>
        <p className="mt-2 text-ink-muted">
          The link may be old or mistyped. If you scanned a table’s QR code, ask staff for a fresh one.
        </p>
      </div>
      <LinkButton href="/" variant="secondary">
        Go to the home page
      </LinkButton>
    </main>
  );
}
