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
/**
 * M-C cinematic board showcase (benchmark): boards listed here open with the new presentation —
 * board on its own side of the viewport, feature copy on the opposite side, soft background blur,
 * masked text reveal. Roll out to every board only after the benchmark is approved (Stage M-D).
 */
export const SHOWCASE_BOARDS: ReadonlySet<string> = new Set(["split"]);
export const BOARD_TRAIL = 0.028;

export type EnvironmentId = "highway" | "cafe";

export interface Chapter {
  id: string;
  index: string;
  label: string;
  start: number;
  environment: EnvironmentId;
}

export const CHAPTERS: Chapter[] = [
  { id: "plan", index: "01", label: "The Plan", start: 0, environment: "highway" },
  { id: "road", index: "02", label: "On the Road", start: 0.19, environment: "highway" },
  { id: "cafe", index: "03", label: "The Café Stop", start: 0.4, environment: "cafe" },
  { id: "beyond", index: "04", label: "Beyond the Trip", start: 0.66, environment: "cafe" },
];

export type WidgetKind = "timeline" | "chat" | "expenses" | "split" | "photos" | "settle" | "everyday";

export interface Feature {
  id: string;
  /** Journey progress at which the car passes the board. */
  t: number;
  side: "left" | "right";
  eyebrow: string;
  title: string;
  body: string;
  widget: WidgetKind;
}

/**
 * Feature boards, ~45 m apart, alternating sides. Names follow tripsil.com/features.
 * "everyday" comes from the storytelling brief — confirm wording with the client.
 */
export const FEATURES: Feature[] = [
  { id: "timeline", t: 0.075, side: "left", eyebrow: "Plan together", title: "Smart Trip Timeline", body: "One shared day-by-day plan.", widget: "timeline" },
  { id: "chat", t: 0.15, side: "right", eyebrow: "Talk it through", title: "Built-in Group Chat", body: "A chat for every trip, next to the plan.", widget: "chat" },
  { id: "expenses", t: 0.225, side: "left", eyebrow: "On the road", title: "Travel Expenses", body: "Log every spend as it happens.", widget: "expenses" },
  { id: "split", t: 0.3, side: "right", eyebrow: "Fair shares", title: "Expense Splitting", body: "Split equally or by custom share.", widget: "split" },
  { id: "memories", t: 0.545, side: "left", eyebrow: "Keep the moments", title: "Shared Trip Memories", body: "One album for the group, by day.", widget: "photos" },
  { id: "settle", t: 0.62, side: "right", eyebrow: "Settle up", title: "Who Owes Whom", body: "Clear balances. Settle in a tap.", widget: "settle" },
  { id: "everyday", t: 0.72, side: "left", eyebrow: "Beyond the trip", title: "Everyday Splitting", body: "Keep splitting shared costs at home.", widget: "everyday" },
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
