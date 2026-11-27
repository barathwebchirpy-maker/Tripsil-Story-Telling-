/**
 * Story configuration for the "Beyond the Trip" journey.
 * Progress values (`start`, `t`) are 0–1 along the whole drive.
 */

export const BRAND = {
  blue: "#0273FC",
  navy: "#1B335E",
  white: "#FFFFFF",
  blush: "#FFF4F4",
} as const;

/* ---------- Motion model (see controller.ts) ---------- */

/** Default cruising speed, in journey progress per second (~6 m/s on this route). */
export const CRUISE_SPEED = 1 / 105;
/** Progress/s added per pixel of wheel/touch scroll. */
export const SCROLL_GAIN = 0.000085;
/** Clamp for the scroll boost (forward / backward), progress/s. */
export const MAX_BOOST = 0.075;
export const MAX_REVERSE = 0.03;
/**
 * Exponential decay rate of the scroll boost (1/s). Higher = returns to cruise faster.
 * M-B: 1.5 → 0.8 together with the acceleration limits below, so a scroll covers about the same ground
 * as before but builds and sheds speed like a car (simulated: 600/2000/5000 px bursts → +26/+53/+88 m
 * vs +21/+62/+111 m before; peak 17/23/28 m/s instead of 20/43/50 m/s).
 */
export const BOOST_DECAY = 0.8;
/** How quickly actual speed follows the target speed (1/s) — the "throttle response". */
export const ACCELERATION = 2.4;
/**
 * Physical limits (M09, m/s²): the car never accelerates harder than ~0.8 g or brakes harder than ~0.5 g
 * (before: up to 4–6 g on a fast scroll). JERK is the rate (1/s) at which the applied acceleration
 * follows the request, so no speed change starts or ends abruptly.
 */
export const MAX_ACCEL = 8;
export const MAX_DECEL = 5;
export const JERK = 7;
/** How quickly cruise fades in/out when resuming / opening a board (1/s). */
export const CRUISE_EASE_IN = 0.9;
export const CRUISE_EASE_OUT = 3.2;
/** Journey counts as finished (closing card) after this progress. */
export const END_AT = 0.93;

/* ---------- Layout ---------- */

/** Lateral position of the car relative to the road centre (negative = left lane). */
export const LANE_OFFSET = -1.9;
/** Lateral distance of feature boards from the road centre. */
export const BOARD_OFFSET = 10.2;
/** Board is "on stage" between t - BOARD_LEAD and t + BOARD_TRAIL. */
export const BOARD_LEAD = 0.085;
export const BOARD_TRAIL = 0.028;

export type EnvironmentId = "highway" | "cafe";

export interface Chapter {
  id: string;
  index: string;
  label: string;
  start: number;
  environment: EnvironmentId;
}

/**
 * Internal journey chapters (homepage story beats). Not website navigation: the visitor stays on Home
 * throughout; these only drive the screen-reader announcement and environment palette.
 */
export const CHAPTERS: Chapter[] = [
  { id: "meet", index: "01", label: "Meet Tripsil", start: 0, environment: "highway" },
  { id: "planner", index: "02", label: "Trip Planner", start: 0.12, environment: "highway" },
  { id: "split", index: "03", label: "Split Expenses", start: 0.25, environment: "highway" },
  { id: "photos", index: "04", label: "Photo Sharing", start: 0.45, environment: "cafe" },
  { id: "chat", index: "05", label: "Chat", start: 0.6, environment: "cafe" },
  { id: "beyond", index: "06", label: "Beyond the Trip", start: 0.68, environment: "cafe" },
];

/** Homepage chapter ids that have a roadside board. */
export type WidgetKind = "meet" | "planner" | "split" | "photos" | "chat" | "everyday";

export interface Feature {
  id: string;
  /** Journey progress at which the car passes the board. */
  t: number;
  side: "left" | "right";
  /** Chapter label on the board, e.g. "Chapter 02". */
  eyebrow: string;
  title: string;
  /** Short benefit line (client brief wording). */
  body: string;
  widget: WidgetKind;
  /**
   * Board → full-screen website chapter (H03 portal). The car stops at `t - PORTAL_STOP_LEAD`
   * (board ahead, beside the road); further scrolling or a click expands the board into the chapter.
   * Enabled on the Trip Planner benchmark only until it is approved (H04 rollout).
   */
  portal?: boolean;
}

/** Progress before a portal board where the car comes to rest (~31 m: board in view ahead, also in portrait). */
export const PORTAL_STOP_LEAD = 0.05;
/** Progress at which the journey reaches its destination: the homepage finale (How it works → footer). */
export const FINALE_AT = 0.9;

/**
 * Roadside boards = homepage chapters (pillars per the Tripsil 2.0 client brief), ~45 m+ apart.
 * Headlines are the client brief's suggested website headlines.
 */
export const FEATURES: Feature[] = [
  { id: "meet", t: 0.075, side: "left", eyebrow: "Chapter 01", title: "Meet Tripsil", body: "One app for the trip — and everyday life with friends.", widget: "meet" },
  { id: "planner", t: 0.15, side: "right", eyebrow: "Chapter 02", title: "Trip Planner", body: "Every destination. One itinerary.", widget: "planner", portal: true },
  { id: "split", t: 0.3, side: "right", eyebrow: "Chapter 03", title: "Split Expenses", body: "Split bills, not friendships.", widget: "split" },
  { id: "photos", t: 0.545, side: "left", eyebrow: "Chapter 04", title: "Photo Sharing", body: "Your memories deserve more than a group chat.", widget: "photos" },
  { id: "chat", t: 0.62, side: "right", eyebrow: "Chapter 05", title: "Chat", body: "Stay connected, wherever life takes you.", widget: "chat" },
  { id: "everyday", t: 0.72, side: "left", eyebrow: "Chapter 06", title: "Beyond the Trip", body: "Dinners, rent, birthdays — the same app after you're home.", widget: "everyday" },
];

export interface EnvironmentPalette {
  skyTop: string;
  horizon: string;
  fog: string;
  ground: string;
  sun: string;
  sunIntensity: number;
  sunOffset: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  foliage: string;
  fogDensity: number;
}

/** Muted, natural palettes — daylight highway, then golden-hour café. */
export const ENVIRONMENTS: Record<EnvironmentId, EnvironmentPalette> = {
  highway: {
    // Late-afternoon "automotive photography" light (R3): art-directed sun 20° up, almost directly behind the direction of travel
    // (long car/tree shadows fall along the verges, the road stays sunlit). The HDRI fill has its sun removed.
    skyTop: "#3b74c3",
    horizon: "#d9e2ea",
    fog: "#d4dce4",
    ground: "#8b9858",
    sun: "#ffe2bf",
    sunIntensity: 7.2, // low sun: irradiance on flat ground ∝ sin(elevation) — compensate so the road reads sunlit
    sunOffset: [11.2, 29.1, 79.1],
    hemiSky: "#e4e8ee",
    hemiGround: "#7a6a4e",
    hemiIntensity: 0.3,
    foliage: "#56603f",
    fogDensity: 0.0013,
  },
  cafe: {
    skyTop: "#5f7db4",
    horizon: "#f0d9c6",
    fog: "#e6d3c3",
    ground: "#998f6c",
    sun: "#ffc792",
    sunIntensity: 3.4,
    // Same azimuth as the highway sun, lower for golden hour (no swing during the blend).
    sunOffset: [11.1, 11.1, 78.4],
    hemiSky: "#f5ded2",
    hemiGround: "#72604b",
    hemiIntensity: 0.16,
    foliage: "#66653f",
    fogDensity: 0.0026,
  },
};

/**
 * R3 Stage B visual benchmark: the opening highway stretch (hero spot → first board → ~0.17)
 * renders the CC0 photographic vegetation + wind. The rest of the route keeps the previous
 * vegetation until the benchmark is approved (Stage C).
 */
export const BENCHMARK_END = 0.17;

/** Progress range over which highway blends into café. */
export const ENV_BLEND: [number, number] = [0.34, 0.47];
/** Timeline position and lateral offset of the café building. */
export const CAFE_T = 0.45;
export const CAFE_LATERAL = 24;
