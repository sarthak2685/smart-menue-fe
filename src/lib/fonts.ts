import { DM_Sans, Instrument_Serif } from "next/font/google";

/*
 * Extra faces for the marketing site and the demo dashboard (design hand-off v2).
 * Bricolage Grotesque and Noto Sans Devanagari already load in the root layout.
 * Apply `brandFonts` as a class on the page wrapper; the CSS reads the variables.
 */
const body = DM_Sans({
  variable: "--font-dm",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
});

export const brandFonts = `${body.variable} ${serif.variable}`;
