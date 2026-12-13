import type { Metadata, Viewport } from "next";
import { DemoDashboard } from "@/components/demo-dashboard/dashboard";
import { brandFonts } from "@/lib/fonts";
import "@/components/demo-dashboard/dashboard.css";

export const metadata: Metadata = {
  title: "Staff dashboard demo",
  description: "A look at the Smart Menu staff dashboard, filled with sample data.",
  robots: { index: false, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0C0D10",
};

// Demo of the staff dashboard (smart-menu-design/source/dashboard.dc.html), sample data only.
export default function DemoDashboardPage() {
  return (
    <div className={`sm-dash ${brandFonts}`}>
      <DemoDashboard />
    </div>
  );
}
