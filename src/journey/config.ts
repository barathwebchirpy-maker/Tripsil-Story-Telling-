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
/**
 * Stage 6 ending: after the last board the car pulls away gently and rolls to rest this far beyond the
 * final stop (golden-hour stretch of the existing route) while the camera pulls back and the closing
 * brand message + download options appear. Peak acceleration of the eased drive = 6·d/T² ≈ 0.7 g.
 */
export const FINALE_DISTANCE_M = 48;
export const FINALE_DRIVE_S = 6.4;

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

/** Product demonstration shown on each board (TRIPSIL_CONTENT_MOTION_MASTER §6). */
export type WidgetKind = "meet" | "planner" | "organize" | "split" | "photos" | "chat" | "everyday";
export const COMPACT_MODULE = { w: 340, h: 210, gap: 18 } as const;

export interface Feature {
  id: string;
  /** Journey progress at which the car passes the board. */
  t: number;
  side: "left" | "right";
  /** Small feature label. */
  eyebrow: string;
  /** Benefit-led headline (exact approved copy). */
  title: string;
  /** Supporting copy (exact approved copy). */
  body: string;
  widget: WidgetKind;
  /**
   * Automatic feature stop: the car brakes to rest `STOP_LEAD` before the board, the presentation
   * plays (focus, side typography, blue/pixel activation, product composition) and one intentional
   * gesture continues to the next board.
   */
  stop?: boolean;
}

/** Progress before a board where the car comes to rest. */
export const STOP_LEAD = 0.03;

/**
 * Seven feature boards on the existing route (positions/sides are the route's existing board slots;
 * text appears opposite each board). Copy: TRIPSIL_CONTENT_MOTION_MASTER.md §6, verbatim.
 */
export const FEATURES: Feature[] = [
  { id: "meet", t: 0.075, side: "left", eyebrow: "Meet Tripsil", title: "Everything you do together, in one app.", body: "Plan trips, split expenses, share memories and stay connected — on the road and in everyday life.", widget: "meet", stop: true },
  { id: "planner", t: 0.15, side: "right", eyebrow: "Trip Planner", title: "Every destination. One itinerary.", body: "From weekend getaways to multi-city adventures, plan every part of your journey — together or on your own.", widget: "planner", stop: true },
  { id: "organize", t: 0.225, side: "left", eyebrow: "Trip Organization", title: "Less to remember. More to experience.", body: "Organize tasks, notes and travel details in one place, with access to your saved itinerary even when you're offline.", widget: "organize", stop: true },
  { id: "split", t: 0.3, side: "right", eyebrow: "Split Expenses", title: "Split bills, not friendships.", body: "Track shared expenses, see who owes what and keep balances clear — on trips or in everyday life.", widget: "split", stop: true },
  { id: "photos", t: 0.545, side: "left", eyebrow: "Photo Sharing", title: "Your memories deserve more than a group chat.", body: "Bring everyone's photos into shared albums and choose exactly who gets to see them.", widget: "photos", stop: true },
  { id: "chat", t: 0.62, side: "right", eyebrow: "Direct & Group Chat", title: "Stay connected, wherever life takes you.", body: "Keep conversations close to the plans, expenses and memories they belong to.", widget: "chat", stop: true },
  { id: "everyday", t: 0.72, side: "left", eyebrow: "EVERYDAY EXPENSES", title: "Make everyday expenses simpler.", body: "From coffee and dinner bills to rent and groceries, manage shared expenses effortlessly with Tripsil.", widget: "everyday", stop: true },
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
