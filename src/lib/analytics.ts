/**
 * Minimal, provider-agnostic event tracking (Stage 6: store badge clicks, download CTA, replay).
 *
 * The project has no analytics provider configured yet, so nothing is sent over the network. Events
 * are pushed to `window.dataLayer` (picked up automatically if Google Tag Manager / GA4 is added later)
 * and re-dispatched as a `tripsil:analytics` DOM event for any other integration. Elements opt in
 * declaratively with `data-track="event_name"` plus optional `data-track-*` attributes, handled by one
 * delegated click listener (installed once; safe to call initAnalytics() repeatedly).
 */

export type TrackProps = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    __tripsilAnalytics?: boolean;
  }
}

export const ANALYTICS_EVENT = "tripsil:analytics";

export function track(event: string, props: TrackProps = {}) {
  if (typeof window === "undefined") return;
  const payload = { event, ...props };
  (window.dataLayer ??= []).push(payload);
  window.dispatchEvent(new CustomEvent(ANALYTICS_EVENT, { detail: payload }));
}

/** One delegated listener for every `[data-track]` element (links keep their native behaviour). */
export function initAnalytics() {
  if (typeof window === "undefined" || window.__tripsilAnalytics) return;
  window.__tripsilAnalytics = true;
  document.addEventListener(
    "click",
    (e) => {
      const el = (e.target as Element | null)?.closest?.("[data-track]") as HTMLElement | null;
      if (!el) return;
      const props: TrackProps = {};
      for (const [k, v] of Object.entries(el.dataset)) {
        if (k.startsWith("track") && k !== "track") props[k.slice(5, 6).toLowerCase() + k.slice(6)] = v;
      }
      if (el instanceof HTMLAnchorElement) props.href = el.href;
      track(el.dataset.track!, props);
    },
    { capture: true },
  );
}
