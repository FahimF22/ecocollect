import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";

const bodyFont = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const headingFont = Bricolage_Grotesque({
  variable: "--font-heading",
  subsets: ["latin"],
});

const monoFont = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

/** Font CSS variables for <html>: shared by the root layout and the global error page. */
export const fontVariables = `${bodyFont.variable} ${headingFont.variable} ${monoFont.variable}`;
