import { AuthPanel } from "@/components/auth/auth-panel";
import { AuthTopBar } from "@/components/auth/auth-shell";
import { brandFonts } from "@/lib/fonts";
import "@/components/landing/landing.css";

// Sign-in and sign-up, laid out from login.dc.html: form column on the left,
// the always-dark "live sync" panel on the right (wraps below on narrow screens).
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`sm-landing ${brandFonts} flex min-h-dvh flex-wrap`}>
      <div className="flex min-h-dvh flex-[1_1_460px] flex-col gap-7 px-5 py-8 sm:px-12">
        <AuthTopBar />
        <main id="main" className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
        <p className="text-[13px] text-(--muted)">© [YEAR] Smart Menu</p>
      </div>
      <AuthPanel />
    </div>
  );
}
