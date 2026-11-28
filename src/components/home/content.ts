/**
 * Homepage facts shared by the header, chapters, finale and standard view.
 * Every URL here was verified on the live Version 1 site (tripsil.com, audited 27 Nov 2026 — see
 * docs/homepage/H01-audit-and-content-mapping.md). Do not add store links, stats or claims that are
 * not in that audit or the Tripsil 2.0 client brief.
 */

export const STORE = {
  appStore: "https://apps.apple.com/us/app/tripsil/id6760128801",
  googlePlay: "https://play.google.com/store/apps/details?id=com.ballphin.tripsil",
} as const;

export const SUPPORT_EMAIL = "support@tripsil.com";

/** Version 1 pages used as temporary destinations until the Version 2 pages exist (routes reserved). */
export const V1 = {
  features: "https://tripsil.com/features/",
  about: "https://tripsil.com/about/",
  faq: "https://tripsil.com/faq/",
  contact: "https://tripsil.com/contact/",
  blog: "https://tripsil.com/blog/",
  privacy: "https://tripsil.com/privacy-policy/",
  terms: "https://tripsil.com/terms-conditions/",
} as const;

export interface NavItem {
  label: string;
  href: string;
  /** Temporary destination on the Version 1 site (opens in a new tab and says so). */
  external?: boolean;
  /** Reserved Version 2 route (documented; not built in this stage). */
  v2Route?: string;
}

/** Primary website navigation: stable journey ids, with related boards used only for active styling. */
export const HEADER_NAV = [
  { label: "Plan", target: "planner", related: ["planner", "organize"] },
  { label: "Split", target: "split", related: ["split", "everyday"] },
  { label: "Connect", target: "photos", related: ["photos", "chat"] },
] as const;

/** Supporting footer links. These remain available even though the primary header is simplified. */
export const NAV: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Features", href: V1.features, external: true, v2Route: "/features" },
  { label: "About", href: V1.about, external: true, v2Route: "/about" },
  { label: "FAQ", href: V1.faq, external: true, v2Route: "/faq" },
  { label: "Contact", href: V1.contact, external: true, v2Route: "/contact" },
  { label: "Blog", href: V1.blog, external: true, v2Route: "/blog" },
];

export const SOCIAL = [
  { label: "Facebook", href: "https://www.facebook.com/tripsilapp" },
  { label: "Instagram", href: "https://www.instagram.com/tripsilapp" },
  { label: "X", href: "https://x.com/tripsilapp" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/tripsilapp" },
] as const;

/** Homepage chapters in story order (ids double as in-page anchors in the standard view). */
export const HOME_CHAPTERS = [
  { id: "meet", label: "Meet Tripsil" },
  { id: "planner", label: "Trip Planner" },
  { id: "split", label: "Split Expenses" },
  { id: "photos", label: "Photo Sharing" },
  { id: "chat", label: "Chat" },
  { id: "everyday", label: "Beyond the Trip" },
  { id: "how-it-works", label: "How it works" },
  { id: "who-its-for", label: "Who it's for" },
  { id: "faq", label: "FAQ" },
  { id: "download", label: "Download" },
] as const;
