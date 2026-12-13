"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "react-hot-toast";
import { ApiError } from "@/lib/api-client";
import { AuthProvider } from "./auth/auth-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            refetchOnWindowFocus: true,
            // Don't hammer the API for errors a retry can't fix.
            retry: (count, error) =>
              !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
          },
          mutations: { retry: false },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>{children}</AuthProvider>
      <Toaster
        position="bottom-center"
        toastOptions={{
          duration: 3500,
          className: "!rounded-md !bg-ink !text-white !text-sm !shadow-float !px-4 !py-2.5",
          success: { iconTheme: { primary: "#24634e", secondary: "#ffffff" } },
          error: { duration: 5000, iconTheme: { primary: "#f8dcd6", secondary: "#9c2a17" } },
        }}
      />
    </QueryClientProvider>
  );
}
