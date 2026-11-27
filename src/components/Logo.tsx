import { ASSETS } from "@/assets";

/**
 * Tripsil logo.
 * Uses the official asset when ASSETS.logo is set. Until then it renders a plain
 * text placeholder in Plus Jakarta Sans — not a redesign of the logo.
 */
export default function Logo({ size = 22, tone = "navy" }: { size?: number; tone?: "navy" | "white" }) {
  if (ASSETS.logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={ASSETS.logo.src} alt={ASSETS.logo.alt} style={{ height: size, width: size * ASSETS.logo.aspect }} />
    );
  }
  return (
    <span
      className="font-extrabold italic leading-none tracking-[-0.03em]"
      style={{ fontSize: size, color: tone === "white" ? "#FFFFFF" : "#1B335E" }}
      title="Placeholder — official Tripsil logo asset required"
    >
      Tripsil
    </span>
  );
}
