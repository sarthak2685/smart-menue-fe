"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { useAuth } from "@/components/auth/auth-provider";
import { RedirectIfAuthenticated } from "@/components/auth/guards";
import { AuthField, AuthInput, FormAlert, PasswordInput, SubmitButton } from "@/components/auth/auth-ui";
import { ApiError, errorMessage } from "@/lib/api-client";
import { authApi } from "@/lib/endpoints";
import { ROLE_LABEL, safeNext } from "@/lib/permissions";
import type { MembershipChoice } from "@/lib/types";

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email").email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { reload } = useAuth();
  const [choices, setChoices] = useState<MembershipChoice[] | null>(null);
  const [selecting, setSelecting] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  async function finish() {
    const me = await reload();
    if (!me) throw new Error("Signed in, but the session could not be read. Try again.");
    toast.success(`Welcome, ${me.user.name.split(" ")[0]}`);
    router.replace(safeNext(params.get("next"), me.membership.role));
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await authApi.login(values.email, values.password);
      if (result.needsSelection) {
        setChoices(result.memberships);
        return;
      }
      await finish();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setFormError("That email and password don’t match.");
      else if (error instanceof ApiError && error.status === 403) setFormError(error.message);
      else setFormError(errorMessage(error));
    }
  });

  async function choose(choice: MembershipChoice) {
    setSelecting(choice.id);
    setFormError(null);
    try {
      await authApi.select(choice.id);
      await finish();
    } catch (error) {
      setFormError(
        error instanceof ApiError && error.status === 401
          ? "That took too long. Sign in again."
          : errorMessage(error),
      );
      if (error instanceof ApiError && error.status === 401) setChoices(null);
    } finally {
      setSelecting(null);
    }
  }

  return (
    <RedirectIfAuthenticated next={params.get("next")}>
      {choices ? (
        <div>
          <button
            type="button"
            onClick={() => setChoices(null)}
            className="mb-8 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-(--line) bg-(--surface) px-4 text-[14px] font-semibold"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
            Back
          </button>
          <h1 className="brico text-[clamp(36px,4vw,52px)] leading-none font-extrabold tracking-[-0.04em]">
            Choose where to <span className="it text-(--accentText)">work.</span>
          </h1>
          <p className="mt-4 text-[17px] text-(--muted)">Your account belongs to more than one outlet or role.</p>
          {formError && (
            <div className="mt-6">
              <FormAlert>{formError}</FormAlert>
            </div>
          )}
          <ul className="mt-8 flex flex-col gap-2.5">
            {choices.map((choice) => (
              <li key={choice.id}>
                <button
                  type="button"
                  onClick={() => void choose(choice)}
                  disabled={Boolean(selecting)}
                  className="lift flex w-full cursor-pointer items-center gap-4 rounded-[20px] border border-(--line) bg-(--surface) p-4 text-left hover:border-(--accentText) disabled:cursor-wait disabled:opacity-60"
                >
                  <span className="brico grid size-12 flex-none place-items-center rounded-[14px] bg-(--surface2) text-[17px] font-extrabold text-(--accentText)">
                    {(choice.outletName || "Outlet").slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-bold">{choice.outletName || "Outlet"}</span>
                    <span className="block text-[13px] text-(--muted)">{ROLE_LABEL[choice.role]}</span>
                  </span>
                  {selecting === choice.id ? (
                    <span className="text-[13px] font-semibold text-(--muted)">Opening…</span>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-(--muted)">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div>
          <p className="up text-[13px] font-bold tracking-[0.14em] text-(--accentText) uppercase">Staff sign in</p>
          <h1
            className="up brico mt-3 text-[48px] leading-[1.02] font-extrabold tracking-[-0.04em]"
            style={{ animationDelay: ".06s" }}
          >
            Welcome <span className="it grad pr-[.06em]">back.</span>
          </h1>
          <p className="up mt-3 text-[17px] text-(--muted)" style={{ animationDelay: ".12s" }}>
            Owners, managers, waiters and chefs all sign in here. You&rsquo;ll see only your part.
          </p>
          <form
            onSubmit={onSubmit}
            className="up mt-[30px] flex flex-col gap-4"
            style={{ animationDelay: ".18s" }}
            noValidate
          >
            {formError && <FormAlert>{formError}</FormAlert>}
            <AuthField label="Email" error={errors.email?.message}>
              {(props) => (
                <AuthInput {...props} type="email" autoComplete="username" inputMode="email" placeholder="you@restaurant.in" {...register("email")} />
              )}
            </AuthField>
            <AuthField
              label="Password"
              error={errors.password?.message}
              aside={
                <button
                  type="button"
                  onClick={() => setForgotOpen((o) => !o)}
                  aria-expanded={forgotOpen}
                  aria-controls="forgot-help"
                  className="min-h-8 cursor-pointer text-[14px] font-semibold text-(--accentText) hover:underline"
                >
                  Forgot?
                </button>
              }
            >
              {(props) => <PasswordInput {...props} autoComplete="current-password" placeholder="••••••••" {...register("password")} />}
            </AuthField>
            <p id="forgot-help" hidden={!forgotOpen} className="rounded-[12px] bg-(--surface2) px-4 py-3 text-[13px] text-(--muted)">
              Self-service resets aren&rsquo;t available yet. Staff should ask the outlet owner; owners can contact the
              Smart Menu platform team.
            </p>
            <div className="mt-1">
              <SubmitButton loading={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</SubmitButton>
            </div>
          </form>
          <p
            className="up mt-5 flex gap-3 rounded-[12px] bg-(--surface2) px-4 py-3.5 text-[13px] text-(--muted)"
            style={{ animationDelay: ".26s" }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px flex-none text-(--accentText)">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            Role-based sign-in, checked on the server. Each restaurant&rsquo;s data is kept separate.
          </p>
          <p className="up mt-6 text-[15px] text-(--muted)" style={{ animationDelay: ".32s" }}>
            New to Smart Menu?{" "}
            <Link href="/signup" className="border-b-2 border-[#FF7A2F] font-bold text-(--fg)">
              Create your outlet
            </Link>
          </p>
        </div>
      )}
    </RedirectIfAuthenticated>
  );
}
