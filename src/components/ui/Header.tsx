"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import gsap from "gsap";
import Logo from "../Logo";
import { journey } from "@/journey/controller";
import { useJourney } from "@/journey/useJourney";
import { LOGO_REVEAL_EVENT } from "./IntroOverlay";
import { HEADER_NAV } from "../home/content";
import { runVeil } from "./JourneyVeil";

/** Header height (px): the portal content area starts below it. Keep in sync with `h-16 lg:h-[72px]`. */
export const HEADER_H = { base: 64, lg: 72 } as const;

/** Opens the homepage's own download section (finale portal in the cinematic view, anchor in the standard view). */
export const DOWNLOAD_EVENT = "tripsil:download";

function NavLinks({ onNavigate, standard, vertical = false }: { onNavigate?: () => void; standard: boolean; vertical?: boolean }) {
  const feature = useJourney((s) => s.feature);
  return (
    <ul className={vertical ? "flex flex-col gap-1" : "flex items-center gap-1"}>
      {HEADER_NAV.map((n) => {
        const active = !standard && !!feature && (n.related as readonly string[]).includes(feature);
        return (
          <li key={n.label}>
            <a
              href={`#${n.target}`}
              aria-current={active ? "location" : undefined}
              onClick={(event) => {
                onNavigate?.();
                if (standard) return;
                event.preventDefault();
                journey.navigateToFeature(n.target);
              }}
              className={`nav-link relative inline-flex items-center rounded-full font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/25 ${
                vertical ? "w-full px-4 py-3 text-[17px]" : "px-3.5 py-2 text-[14.5px]"
              } ${active ? "text-blue" : "text-navy/75 hover:text-navy"}`}
            >
              {n.label}
              {active && !vertical && <span aria-hidden className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full bg-blue" />}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Website header: official logo left · Plan / Split / Connect centred · Download right. Present in
 * every homepage state. Cinematic links target stable feature ids; standard-view links use anchors.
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
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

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

  // Mobile menu (Stage 8): focus moves into the panel on open and back to the toggle on close; Esc and a
  // tap outside close it; while open it owns input (html[data-menu=open] — the journey ignores wheel,
  // touch and keys), without locking page scroll.
  useEffect(() => {
    const root = document.documentElement;
    if (!menu) {
      delete root.dataset.menu;
      return;
    }
    root.dataset.menu = "open";
    // Move focus into the panel; retried briefly because a touch tap's compatibility mouse events can
    // focus the toggle after this effect runs.
    const first = panel.current?.querySelector<HTMLElement>("a, button");
    let tries = 0;
    const focusFirst = () => {
      first?.focus({ preventScroll: true });
      if (document.activeElement !== first && ++tries < 12) raf = requestAnimationFrame(focusFirst);
    };
    let raf = requestAnimationFrame(focusFirst);
    const close = (refocus: boolean) => {
      setMenu(false);
      if (refocus) toggle.current?.focus({ preventScroll: true });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        close(true);
      }
    };
    // A tap outside closes the menu and is consumed, so it never advances the journey by accident.
    const swallow = (ev: Event) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || toggle.current?.contains(t)) return;
      e.preventDefault();
      e.stopPropagation();
      window.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener("click", swallow, true), 600);
      close(false);
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onDown, true);
    return () => {
      cancelAnimationFrame(raf);
      delete root.dataset.menu;
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onDown, true);
    };
  }, [menu]);

  const download = () => {
    setMenu(false);
    window.dispatchEvent(new Event(DOWNLOAD_EVENT));
  };

  const returnHome = (event: MouseEvent<HTMLAnchorElement>) => {
    if (standard) return;
    event.preventDefault();
    setMenu(false);
    if (!journey.getSnapshot().started) return;
    void runVeil(() => journey.replay());
  };

  return (
    <header data-ui className="site-header fixed inset-x-0 top-0 z-40">
      <div className="relative mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-5 lg:h-[72px] lg:px-10">
        <a href="/" onClick={returnHome} aria-label="Tripsil — return to the hero" className="relative z-10 inline-flex shrink-0">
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
          <NavLinks standard={standard} />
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
            ref={toggle}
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

      {/* Always mounted so it can animate; inert + invisible while closed. */}
      <div
        id="mobile-menu"
        ref={panel}
        inert={!menu}
        aria-hidden={!menu}
        className={`absolute inset-x-0 top-full z-20 max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-navy/10 bg-white px-4 pb-6 pt-3 shadow-[0_24px_40px_-24px_rgba(27,51,94,0.35)] transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none lg:hidden ${
          menu ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible -translate-y-2 opacity-0"
        }`}
      >
        <nav aria-label="Main (mobile)">
          <NavLinks standard={standard} vertical onNavigate={() => setMenu(false)} />
        </nav>
        <button
          type="button"
          onClick={download}
          className="mt-4 h-12 w-full rounded-full bg-blue text-[16px] font-semibold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue/30"
        >
          Download Tripsil App
        </button>
      </div>
    </header>
  );
}
