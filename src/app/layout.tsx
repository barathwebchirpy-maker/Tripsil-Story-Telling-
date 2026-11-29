import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  // Stage 8: only the weights the site uses (400–800); no italic file (used only by the text-logo
  // fallback, which never renders while the official logo asset is configured).
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Beyond the Trip — Tripsil",
  description: "Plan, split and travel together. One app for your itinerary, expenses, group chat and trip memories.",
};

export const viewport: Viewport = {
  themeColor: "#FFF4F4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body>{children}</body>
    </html>
  );
}
