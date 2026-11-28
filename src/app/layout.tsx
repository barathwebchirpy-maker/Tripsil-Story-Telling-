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
      <head>
        {/* M-A critical hero assets: fetched in parallel with the JS instead of after hydration.
            crossOrigin matches three.js FileLoader/TextureLoader requests so the preloads are reused. */}
        <link rel="preload" as="image" href="/hero/preview-landscape.webp" media="(orientation: landscape)" fetchPriority="high" />
        <link rel="preload" as="image" href="/hero/preview-portrait.webp" media="(orientation: portrait)" fetchPriority="high" />
        <link rel="preload" as="fetch" href="/assets/car/benchmark-concept.glb" crossOrigin="anonymous" media="(pointer: fine)" />
        <link rel="preload" as="fetch" href="/assets/car/benchmark-concept-lite.glb" crossOrigin="anonymous" media="(pointer: coarse)" />
        <link rel="preload" as="fetch" href="/assets/env/hdri/spaichingen_hill_1k_nosun-rle.hdr" crossOrigin="anonymous" media="(pointer: fine)" />
        <link rel="preload" as="fetch" href="/assets/env/hdri/spaichingen_hill_1k_nosun-512-rle.hdr" crossOrigin="anonymous" media="(pointer: coarse)" />
      </head>
      <body>{children}</body>
    </html>
  );
}
