import type { ReactNode } from "react";
import { STORE } from "./content";

/** Content width + generous vertical rhythm shared by every homepage section. */
export function Section({ id, children, className = "", tone = "white" }: { id?: string; children: ReactNode; className?: string; tone?: "white" | "blush" | "navy" }) {
  const bg = tone === "blush" ? "bg-blush" : tone === "navy" ? "bg-navy text-white" : "bg-white";
  return (
    <section id={id} className={`${bg} ${className}`}>
      <div className="mx-auto w-full max-w-[1200px] px-6 py-20 sm:px-10 sm:py-28">{children}</div>
    </section>
  );
}

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <p className={`text-[13px] font-semibold uppercase tracking-[0.2em] ${light ? "text-[#8CCBFF]" : "text-blue"}`}>{children}</p>;
}

export function H2({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h2 className={`mt-4 text-balance text-[clamp(32px,4.4vw,56px)] font-bold leading-[1.06] tracking-[-0.03em] ${className}`}>{children}</h2>;
}

export function Lead({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mt-5 max-w-[52ch] text-[17px] font-medium leading-relaxed text-navy/70 sm:text-[19px] ${className}`}>{children}</p>;
}

/**
 * Frame for product visuals reconstructed before the real Tripsil 2.0 screens are supplied
 * (internal note: replace with ASSETS.appScreens). Per client direction no visitor-facing
 * "illustrative" caption is shown; an optional `label` renders a plain caption if ever needed.
 */
export function Illustrative({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <figure className={`relative ${className}`}>
      {children}
      {label && <figcaption className="mt-3 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-navy/40">{label}</figcaption>}
    </figure>
  );
}

/** Phone-shaped frame for illustrative screens. */
export function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative mx-auto w-[280px] rounded-[42px] bg-[#0e1726] p-[8px] shadow-[0_40px_80px_-40px_rgba(27,51,94,0.6)] ${className}`}>
      <div className="relative h-[560px] overflow-hidden rounded-[34px] bg-blush">
        <span aria-hidden className="absolute left-1/2 top-[9px] z-10 h-[22px] w-[76px] -translate-x-1/2 rounded-full bg-[#0e1726]" />
        {children}
      </div>
    </div>
  );
}

/**
 * Store buttons with the verified official store URLs. Styled text buttons, NOT the official badge
 * artwork — the official App Store / Google Play badges are pending from the product owner.
 */
export function StoreButtons({ light = false, className = "", placement = "standard_home", compact = false }: { light?: boolean; className?: string; placement?: string; compact?: boolean }) {
  const base = `inline-flex h-14 items-center gap-3 rounded-2xl ${compact ? "gap-2.5 px-3.5 sm:px-5" : "px-5"} text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30 ${
    light ? "bg-white text-navy hover:bg-white/90" : "bg-navy text-white hover:bg-[#13274a]"
  }`;
  return (
    <div className={`flex flex-wrap ${compact ? "gap-2.5 sm:gap-3" : "gap-3"} ${className}`}>
      <a
        href={STORE.appStore}
        target="_blank"
        rel="noopener noreferrer"
        className={base}
        aria-label="Download Tripsil on the App Store (opens in a new tab)"
        data-store-badge="app_store"
        data-track="store_badge_click"
        data-track-store="app_store"
        data-track-placement={placement}
      >
        <AppleIcon />
        <span className="leading-tight">
          <span className="block text-[11px] font-medium opacity-70">Download on the</span>
          <span className="block text-[17px] font-semibold">App Store</span>
        </span>
      </a>
      <a
        href={STORE.googlePlay}
        target="_blank"
        rel="noopener noreferrer"
        className={base}
        aria-label="Get Tripsil on Google Play (opens in a new tab)"
        data-store-badge="google_play"
        data-track="store_badge_click"
        data-track-store="google_play"
        data-track-placement={placement}
      >
        <PlayIcon />
        <span className="leading-tight">
          <span className="block text-[11px] font-medium opacity-70">Get it on</span>
          <span className="block text-[17px] font-semibold">Google Play</span>
        </span>
      </a>
    </div>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden fill="currentColor">
      <path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.5 1.3-2.6 0 0-2.5-1-2.5-3.6zM14.1 5.6c.6-.8 1.1-1.8 1-2.9-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.7-1.3z" />
    </svg>
  );
}
function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden fill="currentColor">
      <path d="M4.6 2.8c-.3.3-.5.8-.5 1.4v15.6c0 .6.2 1.1.5 1.4l8.6-9.2-8.6-9.2zm9.8 10.5 2.5 2.7-10.1 5.8 7.6-8.5zm0-2.6L6.8 2.2 16.9 8l-2.5 2.7zm3.8-1.9 2.9 1.7c.8.5.8 1.2 0 1.7l-2.9 1.7-2.7-2.6 2.7-2.5z" />
    </svg>
  );
}

/** Minimal line-icon family (24px grid, 1.8 stroke) used across the chapters. */
export function Icon({ name, className = "h-6 w-6" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

const ICONS = {
  plane: <path d="M10.5 13.5 3 11l1.5-1.5 7.5 1 4-4c.8-.8 2.2-.8 3 0s.8 2.2 0 3l-4 4 1 7.5L15.5 22 13 14.5" />,
  bed: (
    <>
      <path d="M3 18v-8m18 8v-5a3 3 0 0 0-3-3H10v8" />
      <path d="M3 15h18" />
      <circle cx="6.5" cy="11.5" r="1.5" />
    </>
  ),
  bus: (
    <>
      <rect x="4" y="3" width="16" height="15" rx="3" />
      <path d="M4 11h16M8 21v-3m8 3v-3" />
    </>
  ),
  ticket: <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />,
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  check: <path d="M4 12.5 9 17.5 20 6.5" />,
  note: (
    <>
      <path d="M5 3h10l4 4v14H5z" />
      <path d="M9 12h6M9 16h4" />
    </>
  ),
  clip: <path d="M20 11.5 12.4 19a5 5 0 0 1-7.1-7.1l7.8-7.8a3.4 3.4 0 0 1 4.8 4.8l-7.7 7.8a1.7 1.7 0 0 1-2.4-2.4l7-7" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.2A6.5 6.5 0 0 1 21.5 20" />
    </>
  ),
  offline: <path d="M2 8.5a15 15 0 0 1 5-2.8M22 8.5A15 15 0 0 0 10.6 5M5.5 12a10 10 0 0 1 4-2.2M18.5 12a10 10 0 0 0-2.2-1.4M9 15.5a5 5 0 0 1 5.5-.7M12 19h.01M3 3l18 18" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4m8-4v4" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M8.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 7a2 2 0 0 1 2-2h12v4" />
      <rect x="3" y="9" width="18" height="11" rx="2" />
      <path d="M16 14.5h2" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="2" />
      <path d="m21 16-5-5-9 9" />
    </>
  ),
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.4-4.4" />
    </>
  ),
  arrowDown: <path d="M12 5v14m-6-6 6 6 6-6" />,
  arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
} as const;
