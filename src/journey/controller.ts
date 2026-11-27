import gsap from "gsap";
import { MathUtils } from "three";
import {
  ACCELERATION,
  BOARD_LEAD,
  BOARD_TRAIL,
  BOOST_DECAY,
  CHAPTERS,
  CRUISE_EASE_IN,
  CRUISE_EASE_OUT,
  CRUISE_SPEED,
  END_AT,
  FEATURES,
  FINALE_AT,
  PORTAL_STOP_LEAD,
  JERK,
  MAX_ACCEL,
  MAX_BOOST,
  MAX_DECEL,
  MAX_REVERSE,
  SCROLL_GAIN,
} from "./config";

/**
 * JourneyController — the single source of truth for the journey.
 *
 * Motion model (per frame, see tick()):
 *   cruise      0..1  eases to 1 while playing, to 0 when paused or a board is open
 *   boost       progress/s added by scroll impulses, decays exponentially to 0
 *   targetSpeed = CRUISE_SPEED * cruise + boost
 *   speed       eases toward targetSpeed (throttle response), progress += speed * dt
 *
 * Hot values (read every frame by the 3D scene, never React state):
 *   progress, velocity, acceleration, introBlend, focusBlend
 * Cold values (React UI subscribes through useJourney): the snapshot.
 */

export interface JourneySnapshot {
  /** The live car is prepared, compiled and visible (Explore can be enabled). */
  ready: boolean;
  /** First meaningful hero visual is on screen (matching preview still or live scene) — hero timeline t=0. */
  heroVisible: boolean;
  /** The hero reveal reached the conversation beat (chat notifications may start). */
  heroIntroDone: boolean;
  /** The live WebGL scene has compiled its shaders and is rendering. */
  live: boolean;
  started: boolean;
  /** Cruise enabled (play) vs. paused. */
  playing: boolean;
  /** Progress, quantised for UI. */
  progress: number;
  chapterIndex: number;
  /** Comma-joined ids of boards currently on stage. */
  visibleBoards: string;
  focusedBoard: string | null;
  reducedMotion: boolean;
  ended: boolean;
  /** Visitor has used scroll at least once (hides the hint). */
  hasScrolled: boolean;
  /**
   * H03 portal (board → full-screen website chapter). `portal` is the chapter id ("planner", …, or
   * "finale" for the closing homepage sections); `portalPhase` drives the UI transition.
   * While a portal is set the car is held and scroll input belongs to the HTML content.
   */
  portal: string | null;
  portalPhase: "idle" | "expanding" | "open" | "collapsing";
  /** Gate (portal stop) the car is resting at, waiting for the visitor to scroll in. */
  arrived: string | null;
}

export type JourneyMode =
  | "HERO"
  | "ENTERING"
  | "DRIVING"
  | "APPROACHING_BOARD"
  | "EXPANDING_BOARD"
  | "CONTENT_ACTIVE"
  | "COLLAPSING_BOARD"
  | "RESUMING"
  | "JOURNEY_COMPLETE";

/** Gate = a point on the route where the car stops and a website chapter can be entered. */
export const GATES: { id: string; p: number }[] = [
  ...FEATURES.filter((f) => f.portal).map((f) => ({ id: f.id, p: f.t - PORTAL_STOP_LEAD })),
  { id: "finale", p: FINALE_AT },
].sort((a, b) => a.p - b.p);

/** Scroll distance (px) needed at a gate to enter its chapter — one small gesture, not a hair trigger. */
const ENTER_INTENT_PX = 90;
/** Braking used to arrive at a gate (m/s²) — below MAX_DECEL so the stop is gentle. */
const GATE_BRAKE = 3.2;
/** Seconds the car rests at a gate before scroll can open the chapter (ignores trackpad inertia). */
const ARRIVE_SETTLE_S = 0.6;

const INITIAL: JourneySnapshot = {
  ready: false,
  heroVisible: false,
  heroIntroDone: false,
  live: false,
  started: false,
  playing: false,
  progress: 0,
  chapterIndex: 0,
  visibleBoards: "",
  focusedBoard: null,
  reducedMotion: false,
  ended: false,
  hasScrolled: false,
  portal: null,
  portalPhase: "idle",
  arrived: null,
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

class JourneyController {
  progress = 0;
  /** Measured progress units per second (drives wheels, camera, etc.). */
  velocity = 0;
  /** Measured change of velocity per second (drives body pitch). */
  acceleration = 0;
  /** 0 = establishing shot, 1 = follow camera. */
  introBlend = 0;
  /** 0 = follow camera, 1 = focused on a board. */
  focusBlend = 0;
  /** Set when the camera should snap instead of easing (e.g. replay). */
  cut = true;
  /** Simulated seconds since load (frame-rate independent; used for diagnostics). */
  elapsed = 0;

  /** Internal drive state. */
  private speed = 0;
  private boost = 0;
  private cruise = 0;
  /** Applied acceleration (progress/s²), jerk-limited. */
  private drive = 0;
  /** Metres per unit of progress (set by the scene from the road length) for the physical limits. */
  private metres = 618;
  /** Gates completed in the forward direction (reset when the car goes back before them). */
  private passed = new Set<string>();
  /** Accumulated forward scroll while resting at a gate. */
  private enterIntent = 0;
  private closeDirection: "forward" | "back" = "forward";
  /** Wall-clock time of the last state transition (for the RESUMING mode window). */
  private resumedAt = -Infinity;
  private arrivedAt = -Infinity;

  /** Single descriptive state (H-brief §20) derived from the snapshot + hot values. */
  get mode(): JourneyMode {
    const s = this.snapshot;
    if (!s.started) return "HERO";
    if (s.portal === "finale" && s.portalPhase === "open") return "JOURNEY_COMPLETE";
    if (s.portalPhase === "expanding") return "EXPANDING_BOARD";
    if (s.portalPhase === "open") return "CONTENT_ACTIVE";
    if (s.portalPhase === "collapsing") return "COLLAPSING_BOARD";
    if (this.introBlend < 1) return "ENTERING";
    if (this.elapsed - this.resumedAt < 1.5) return "RESUMING";
    const next = this.nextGate();
    if (s.arrived || (next && (next.p - this.progress) * this.metres < 40)) return "APPROACHING_BOARD";
    return "DRIVING";
  }

  private nextGate() {
    for (const g of GATES) if (g.p > this.progress - 1e-5 && !this.passed.has(g.id)) return g;
    return null;
  }

  /** Board click or scroll at a gate: expand the chapter. */
  openPortal(id: string) {
    const s = this.snapshot;
    // The finale (download, FAQ, footer) is reachable from anywhere, even the hero (header Download).
    if ((!s.started && id !== "finale") || s.portal) return;
    this.killSeek();
    this.boost = 0;
    this.enterIntent = 0;
    const isBoard = FEATURES.some((f) => f.id === id);
    this.set({ portal: id, portalPhase: "expanding", focusedBoard: isBoard ? id : null, hasScrolled: true });
  }

  /** Called by the portal UI when a transition completes. */
  setPortalPhase(phase: "open") {
    if (this.snapshot.portal && this.snapshot.portalPhase === "expanding") this.set({ portalPhase: phase });
  }

  /**
   * Leave a chapter. forward = continue the drive (gate marked passed, cruise resumes once the
   * collapse finished); back = return to the road and stay at the board.
   */
  closePortal(direction: "forward" | "back") {
    const s = this.snapshot;
    if (!s.portal || s.portalPhase === "collapsing") return;
    if (s.portal === "finale" && direction === "forward") return; // the homepage ends there
    this.closeDirection = direction;
    // Camera starts returning to the chase framing with the collapse; the car stays held until done.
    this.set({ portalPhase: "collapsing", focusedBoard: null });
  }

  /** Called by the portal UI when the collapse animation has finished. */
  finishPortal() {
    const s = this.snapshot;
    if (!s.portal) return;
    const id = s.portal;
    this.enterIntent = 0;
    if (this.closeDirection === "forward") {
      this.passed.add(id);
      this.resumedAt = this.elapsed;
      this.set({ portal: null, portalPhase: "idle", arrived: null, playing: true });
    } else {
      this.set({ portal: null, portalPhase: "idle" });
    }
  }

  /** Road length in metres covered by progress 0 → 1 (see three/path.ts TRAVEL_LENGTH). */
  setRouteLength(metres: number) {
    if (metres > 0) this.metres = metres;
  }
  /**
   * Chapter travel (M09): a cubic Hermite drive from the current position AND speed to the target,
   * arriving at cruising speed — no stop at the start, no stop at the end, integrated in tick() with
   * the same dt as everything else (wheels/camera never see a timing mismatch).
   */
  private seekDrive: { p0: number; p1: number; m0: number; m1: number; t: number; dur: number; v1: number } | null = null;

  private listeners = new Set<() => void>();
  private snapshot: JourneySnapshot = INITIAL;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => INITIAL;

  private set(patch: Partial<JourneySnapshot>) {
    let changed = false;
    for (const key in patch) {
      const k = key as keyof JourneySnapshot;
      if (this.snapshot[k] !== patch[k]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((l) => l());
  }

  markReady() {
    this.set({ ready: true, heroVisible: true });
  }

  markHeroVisible() {
    this.set({ heroVisible: true });
  }

  markHeroIntroDone() {
    this.set({ heroIntroDone: true });
  }

  markLive() {
    this.set({ live: true });
  }

  setReducedMotion(value: boolean) {
    this.set({ reducedMotion: value });
  }

  /** "Explore the Trip": camera moves to the car and cruising begins. */
  start() {
    if (this.snapshot.started) return;
    const reduced = this.snapshot.reducedMotion;
    this.set({ started: true, playing: true });
    if (reduced) {
      this.introBlend = 1;
      this.cut = true;
    } else {
      gsap.to(this, { introBlend: 1, duration: 3.2, ease: "power2.inOut" }); // Phase 1 entry timing
    }
  }

  play() {
    if (!this.snapshot.started) return this.start();
    if (this.progress >= END_AT) this.restart();
    this.set({ playing: true, focusedBoard: null });
  }

  pause() {
    this.set({ playing: false });
  }

  toggle() {
    if (this.snapshot.playing) this.pause();
    else this.play();
  }

  private restart() {
    this.killSeek();
    this.passed.clear();
    this.set({ arrived: null });
    this.progress = 0;
    this.speed = this.boost = this.drive = 0;
    this.cut = true;
  }

  /**
   * Scroll / swipe / arrow-key impulse in pixels (positive = forward).
   * Adds a temporary speed boost that decays back to cruise.
   */
  impulse(px: number) {
    const s = this.snapshot;
    if (!s.started) return;
    if (s.portal) return; // the HTML chapter owns scrolling while it is on screen
    if (s.arrived && px > 0) {
      // Momentum from the scroll that drove the car here must not tip it into the chapter: only input
      // after the car has rested briefly counts (a new deliberate scroll, or a continued slow one).
      if (this.elapsed - this.arrivedAt < ARRIVE_SETTLE_S) return;
      this.enterIntent += px;
      if (!s.hasScrolled) this.set({ hasScrolled: true });
      if (this.enterIntent >= ENTER_INTENT_PX) this.openPortal(s.arrived);
      return;
    }
    this.killSeek();
    if (s.focusedBoard) this.clearFocus();
    this.boost = MathUtils.clamp(this.boost + px * SCROLL_GAIN, -MAX_REVERSE, MAX_BOOST);
    if (!s.hasScrolled) this.set({ hasScrolled: true });
  }

  /** Animate to a progress value (chapter navigation), then keep cruising from there. */
  goTo(p: number) {
    p = clamp01(p);
    this.killSeek();
    this.set({ focusedBoard: null });
    this.boost = 0;
    const duration = this.snapshot.reducedMotion ? 0 : MathUtils.clamp(Math.abs(p - this.progress) * 6, 0.8, 3.2);
    if (duration === 0) {
      this.progress = p;
      this.cut = true;
      return;
    }
    const delta = p - this.progress;
    // Tangents in Hermite space (progress per unit of normalised time); limited to 2.5·|Δ| so the drive
    // never overshoots or reverses (monotone), and a start against the travel direction eases from 0.
    const limit = 2.5 * Math.abs(delta);
    const tangent = (v: number) => (Math.sign(v) === Math.sign(delta) ? MathUtils.clamp(v * duration, -limit, limit) : 0);
    const v1 = p >= 1 ? 0 : CRUISE_SPEED * (this.snapshot.reducedMotion ? 0.6 : 1) * this.cruise;
    this.seekDrive = { p0: this.progress, p1: p, m0: tangent(this.speed), m1: tangent(v1), t: 0, dur: duration, v1 };
  }

  /** Jump directly (progress-bar scrubbing). */
  seek(p: number) {
    this.killSeek();
    this.boost = 0;
    this.speed = this.drive = 0;
    this.progress = clamp01(p);
    this.set({ focusedBoard: null });
  }

  goToChapter(index: number) {
    const chapter = CHAPTERS[index];
    if (chapter) this.goTo(chapter.start);
  }

  /** Open / close a feature board. Opening eases the car to a stop; closing resumes. */
  focusBoard(id: string) {
    if (FEATURES.find((f) => f.id === id)?.portal) return this.openPortal(id);
    this.set({ focusedBoard: this.snapshot.focusedBoard === id ? null : id });
  }

  clearFocus() {
    if (this.snapshot.portal) return this.closePortal("back"); // Esc inside a chapter: back to the road
    this.set({ focusedBoard: null });
  }

  private killSeek() {
    this.seekDrive = null;
  }

  /** Advance one frame. Must run before anything reads hot values. */
  tick(dt: number) {
    if (dt <= 0) return;
    this.elapsed += dt;
    const s = this.snapshot;
    const prev = this.progress;
    const prevVelocity = this.velocity;

    const drive = this.seekDrive;
    if (drive) {
      drive.t = Math.min(drive.dur, drive.t + dt);
      const x = drive.t / drive.dur;
      const x2 = x * x;
      const x3 = x2 * x;
      this.progress = (2 * x3 - 3 * x2 + 1) * drive.p0 + (x3 - 2 * x2 + x) * drive.m0 + (-2 * x3 + 3 * x2) * drive.p1 + (x3 - x2) * drive.m1;
      this.speed = (this.progress - prev) / dt;
      if (x >= 1) {
        this.progress = drive.p1;
        this.speed = drive.v1; // hands straight back to cruising (cruise level unchanged)
        this.drive = 0;
        this.seekDrive = null;
      }
    } else if (s.started) {
      const holding = !!s.focusedBoard || !!s.portal;
      const cruiseTarget = s.playing && !holding && this.progress < 1 ? 1 : 0;
      this.cruise = MathUtils.damp(this.cruise, cruiseTarget, cruiseTarget > this.cruise ? CRUISE_EASE_IN : CRUISE_EASE_OUT, dt);
      this.boost = MathUtils.damp(this.boost, 0, holding ? 8 : BOOST_DECAY, dt);

      const cruiseSpeed = CRUISE_SPEED * (s.reducedMotion ? 0.6 : 1);
      const target = cruiseSpeed * this.cruise + this.boost;
      // Throttle response (ACCELERATION), capped to physical limits, applied through a jerk filter.
      let want = (MathUtils.damp(this.speed, target, ACCELERATION, dt) - this.speed) / dt;
      const speedingUp = want >= 0 === this.speed >= 0;
      const cap = (speedingUp ? MAX_ACCEL : MAX_DECEL) / this.metres;
      want = MathUtils.clamp(want, -cap, cap);
      this.drive = MathUtils.damp(this.drive, want, JERK, dt);
      const next = this.speed + this.drive * dt;
      // Arrive, never overshoot (no creeping backwards after a stop).
      if ((this.speed - target) * (next - target) < 0) {
        this.speed = target;
        this.drive = 0;
      } else this.speed = next;
      // Gates: brake physically so the car comes to rest exactly at the next chapter stop (scrolling
      // cannot overshoot it). v_max = sqrt(2·a·d) for the remaining distance d.
      const gate = this.nextGate();
      if (gate && this.speed > 0) {
        const d = Math.max(0, (gate.p - this.progress) * this.metres);
        const vmax = Math.sqrt(2 * GATE_BRAKE * d) / this.metres;
        if (this.speed > vmax) {
          this.speed = vmax;
          this.drive = Math.min(this.drive, 0);
          this.boost = Math.min(this.boost, vmax);
        }
      }
      this.progress += this.speed * dt;
      if (gate && this.progress >= gate.p - 1e-6) {
        this.progress = gate.p;
        this.speed = this.boost = this.drive = 0;
        if (s.arrived !== gate.id) {
          this.arrivedAt = this.elapsed;
          this.set({ arrived: gate.id });
        }
      }

      if (this.progress >= 1) {
        this.progress = 1;
        this.speed = Math.min(this.speed, 0);
        this.boost = Math.min(this.boost, 0);
        this.drive = Math.min(this.drive, 0);
      } else if (this.progress <= 0) {
        this.progress = 0;
        this.speed = Math.max(this.speed, 0);
        this.boost = Math.max(this.boost, 0);
        this.drive = Math.max(this.drive, 0);
      }
    }

    // Leaving a gate backwards, or rolling back before a passed gate, re-arms it.
    if (s.arrived) {
      const g = GATES.find((x) => x.id === s.arrived);
      if (g && this.progress < g.p - 0.0015) this.set({ arrived: null });
    }
    for (const g of GATES) if (this.passed.has(g.id) && this.progress < g.p - 0.02) this.passed.delete(g.id);
    this.enterIntent = MathUtils.damp(this.enterIntent, 0, 1.5, dt);

    this.velocity = (this.progress - prev) / dt;
    this.acceleration = MathUtils.damp(this.acceleration, (this.velocity - prevVelocity) / dt, 4, dt);
    this.focusBlend = MathUtils.damp(this.focusBlend, s.focusedBoard ? 1 : 0, s.reducedMotion ? 12 : 2.4, dt);

    const p = this.progress;
    let chapterIndex = 0;
    for (let i = 0; i < CHAPTERS.length; i++) if (p + 0.001 >= CHAPTERS[i].start) chapterIndex = i;
    const visibleBoards = FEATURES.filter((f) => p > f.t - BOARD_LEAD && p < f.t + BOARD_TRAIL)
      .map((f) => f.id)
      .join(",");

    this.set({
      progress: Math.round(p * 1000) / 1000,
      chapterIndex,
      visibleBoards,
      ended: s.started && p >= END_AT,
    });
  }
}

export const journey = new JourneyController();
