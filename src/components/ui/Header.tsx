"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import Logo from "../Logo";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { LOGO_REVEAL_EVENT } from "./IntroOverlay";
import { NAV } from "../home/content";

/** Header height (px): the portal content area starts below it. Keep in sync with `h-16 lg:h-[72px]`. */
export const HEADER_H = { base: 64, lg: 72 } as const;

/** Opens the homepage's own download section (finale portal in the cinematic view, anchor in the standard view). */
export const DOWNLOAD_EVENT = "tripsil:download";

function NavLinks({ onNavigate, vertical = false }: { onNavigate?: () => void; vertical?: boolean }) {
  // Route-based active state: the whole cinematic journey and every expanded chapter are the Home page.
  const pathname = usePathname();
  return (
    <ul className={vertical ? "flex flex-col gap-1" : "flex items-center gap-1"}>
      {NAV.map((n) => {
        const active = !n.external && pathname === n.href;
        return (
          <li key={n.label}>
            <a
              href={n.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              {...(n.external ? { target: "_blank", rel: "noopener noreferrer", title: `${n.label} — opens the current tripsil.com page in a new tab` } : {})}
              className={`nav-link relative inline-flex items-center rounded-full font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/25 ${
                vertical ? "w-full px-4 py-3 text-[17px]" : "px-3.5 py-2 text-[14.5px]"
              } ${active ? "text-blue" : "text-navy/75 hover:text-navy"}`}
            >
              {n.label}
              {n.external && <span className="sr-only"> (opens tripsil.com in a new tab)</span>}
              {active && !vertical && <span aria-hidden className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full bg-blue" />}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Website header (H02): official logo left · navigation centred · Download right. Present in every
 * homepage state (hero, journey, chapters, finale). Home stays active throughout (aria-current).
 *
 * Hero: the single logo element is FLIP-transformed into the centred hero slot above the headline
 * (no duplicate logo) and revealed on the hero timeline's logo beat. Explore the Trip: the same element
 * travels into its permanent top-left place (0.95 s) during the original camera entry.
 * `standard` = conventional homepage (no cinematic layer): logo docked from the start.
 */
export default function Header({ standard = false }: { standard?: boolean }) {
  const started = useJourney((s) => s.started);
  const reduced = useJourney((s) => s.reducedMotion);
  const flip = useRef<HTMLSpanElement>(null);
  const reveal = useRef<HTMLSpanElement>(null);
  const [menu, setMenu] = useState(false);

  // Place the logo at the hero slot (and keep it there on resize while the hero is showing).
  useLayoutEffect(() => {
    if (standard) return;
    const place = () => {
      const el = flip.current;
      const slot = document.getElementById("hero-logo-slot");
      if (!el || !slot || journey.getSnapshot().started) return;
      gsap.set(el, { x: 0, y: 0, scale: 1 });
      const a = el.getBoundingClientRect();
      const b = slot.getBoundingClientRect();
      gsap.set(el, {
        x: b.left + b.width / 2 - (a.left + a.width / 2),
        y: b.top + b.height / 2 - (a.top + a.height / 2),
        scale: b.height / a.height,
        transformOrigin: "50% 50%",
      });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [standard]);

  // Logo beat of the hero timeline.
  useEffect(() => {
    if (standard) return;
    const show = () => {
      if (!reveal.current) return;
      if (journey.getSnapshot().reducedMotion) gsap.set(reveal.current, { opacity: 1, y: 0, clipPath: "none" });
      else
        gsap.fromTo(
          reveal.current,
          { opacity: 0, y: 12, clipPath: "inset(0% 0% 100% 0%)" },
          { opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "power3.out" },
        );
    };
    window.addEventListener(LOGO_REVEAL_EVENT, show);
    return () => window.removeEventListener(LOGO_REVEAL_EVENT, show);
  }, [standard]);

  // Explore the Trip: centre → top-left as one continuous element.
  useEffect(() => {
    if (standard || !started || !flip.current) return;
    gsap.to(reveal.current, { opacity: 1, y: 0, clipPath: "none", duration: 0.3 });
    const tw = gsap.to(flip.current, { x: 0, y: 0, scale: 1, duration: reduced ? 0 : 0.95, ease: "power3.inOut" });
    return () => {
      tw.kill();
    };
  }, [started, reduced, standard]);

  // Mobile menu: Esc closes it.
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  const download = () => {
    setMenu(false);
    window.dispatchEvent(new Event(DOWNLOAD_EVENT));
  };

  return (
    <header data-ui className="site-header fixed inset-x-0 top-0 z-40">
      <div className="relative mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-5 lg:h-[72px] lg:px-10">
        <a href="/" aria-label="Tripsil — Home" className="relative z-10 inline-flex shrink-0">
          {/* The one official logo (FLIP-moved into the hero slot while the hero is showing). */}
          <span ref={flip} className="inline-flex will-change-transform">
            <span
              ref={reveal}
              className={`${standard ? "" : "logo-pending"} flex items-center rounded-full border border-navy/[0.06] bg-white/90 px-3.5 py-1.5 shadow-[0_6px_24px_-14px_rgba(27,51,94,0.45)]`}
            >
              <Logo size={24} />
            </span>
          </span>
        </a>

        <nav aria-label="Main" className="absolute inset-x-0 hidden justify-center lg:flex">
          <NavLinks />
        </nav>

        <div className="relative z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={download}
            className="hidden h-11 items-center rounded-full bg-blue px-5 text-[14.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(2,115,252,0.8)] transition-colors hover:bg-[#0062dc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30 sm:inline-flex"
          >
            Download Tripsil App
          </button>
          <button
            type="button"
            aria-expanded={menu}
            aria-controls="mobile-menu"
            aria-label={menu ? "Close menu" : "Open menu"}
            onClick={() => setMenu((m) => !m)}
            className="grid h-11 w-11 place-items-center rounded-full text-navy transition-colors hover:bg-navy/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/25 lg:hidden"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              {menu ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {menu && (
        <div id="mobile-menu" className="border-t border-navy/10 bg-white px-4 pb-6 pt-3 shadow-[0_24px_40px_-24px_rgba(27,51,94,0.35)] lg:hidden">
          <nav aria-label="Main">
            <NavLinks vertical onNavigate={() => setMenu(false)} />
          </nav>
          <button
            type="button"
            onClick={download}
            className="mt-4 h-12 w-full rounded-full bg-blue text-[16px] font-semibold text-white"
          >
            Download Tripsil App
          </button>
        </div>
      )}
    </header>
  );
}
