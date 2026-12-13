"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { useAuth } from "@/components/auth/auth-provider";
import { RedirectIfAuthenticated } from "@/components/auth/guards";
import { AuthField, AuthInput, FormAlert, PasswordInput, SubmitButton } from "@/components/auth/auth-ui";
import { ApiError, errorMessage } from "@/lib/api-client";
import { authApi } from "@/lib/endpoints";

// Mirrors SignupDto in be/src/modules/auth/auth.controller.ts.
const schema = z.object({
  outletName: z.string().trim().min(2, "Use at least 2 characters").max(80, "Keep it under 80 characters"),
  ownerName: z.string().trim().min(2, "Use at least 2 characters").max(80, "Keep it under 80 characters"),
  email: z.string().trim().min(1, "Enter your email").email("Enter a valid email").max(200),
  password: z.string().min(8, "Use at least 8 characters").max(72, "Use at most 72 characters"),
});
type Values = z.infer<typeof schema>;

export default function SignupPage() {
  const router = useRouter();
  const { reload } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await authApi.signup(values);
      await reload();
      toast.success(`${values.outletName} is ready`);
      router.replace("/app/menu");
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError("email", { message: "An account already uses this email. Sign in instead." });
      } else {
        setFormError(errorMessage(error));
      }
    }
  });

  return (
    <RedirectIfAuthenticated>
      <p className="up text-[13px] font-bold tracking-[0.14em] text-(--accentText) uppercase">New outlet</p>
      <h1 className="up brico mt-3 text-[48px] leading-[1.02] font-extrabold tracking-[-0.04em]" style={{ animationDelay: ".06s" }}>
        Open your <span className="it grad pr-[.06em]">outlet.</span>
      </h1>
      <p className="mt-4 text-[17px] text-(--muted)">
        You’ll be the owner. Add your menu and tables next, then invite your team.
      </p>
      <form onSubmit={onSubmit} className="mt-9 flex flex-col gap-5" noValidate>
        {formError && <FormAlert>{formError}</FormAlert>}
        <AuthField label="Restaurant or café name" error={errors.outletName?.message}>
          {(props) => <AuthInput {...props} autoComplete="organization" placeholder="Hari Bhavan" {...register("outletName")} />}
        </AuthField>
        <AuthField label="Your name" error={errors.ownerName?.message}>
          {(props) => <AuthInput {...props} autoComplete="name" {...register("ownerName")} />}
        </AuthField>
        <AuthField label="Email" error={errors.email?.message}>
          {(props) => <AuthInput {...props} type="email" autoComplete="email" inputMode="email" {...register("email")} />}
        </AuthField>
        <AuthField label="Password" hint="At least 8 characters." error={errors.password?.message}>
          {(props) => <PasswordInput {...props} autoComplete="new-password" {...register("password")} />}
        </AuthField>
        <div className="mt-1">
          <SubmitButton loading={isSubmitting}>{isSubmitting ? "Creating outlet…" : "Create outlet"}</SubmitButton>
        </div>
      </form>
      <p className="mt-8 text-[15px] text-(--muted)">
        Already have an account?{" "}
        <Link href="/login" className="border-b-2 border-[#FF7A2F] font-bold text-(--fg)">
          Sign in
        </Link>
      </p>
    </RedirectIfAuthenticated>
  );
}
