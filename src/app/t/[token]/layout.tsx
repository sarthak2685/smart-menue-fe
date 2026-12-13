import type { Metadata } from "next";
import { Suspense } from "react";
import { Spinner } from "@/components/ui/spinner";

// Table pages are private to whoever holds the QR code.
export const metadata: Metadata = {
  title: "Menu",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function TableLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-paper">
          <Spinner className="size-6 text-leaf-700" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
