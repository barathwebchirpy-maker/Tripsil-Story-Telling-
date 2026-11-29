import { markJourney } from "./diagnostics";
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
  FINALE_DISTANCE_M,
  FINALE_DRIVE_S,
  FEATURES,
  STOP_LEAD,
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
   * Automatic feature stop. `feature` = board being presented (car stopping / stopped at it).
   * `featurePhase`: reveal (focus + side text) → pixel (blue/pixel activation) → demo (product motion)
   * → hold (completed frame) → exit (retract, car about to drive to the next board). While set, the car
   * is held and one intentional gesture decides when the journey continues.
   */
  feature: string | null;
  featurePhase: "idle" | "reveal" | "pixel" | "demo" | "hold" | "exit";
  /**
   * Stage 6 closing sequence: set when the car leaves the last board (or Download jumps here). The car
   * rolls to rest at the finale point, the camera pulls back and the brand message / download options
   * show. A deliberate reverse gesture returns to the last board.
   */
  finale: boolean;
  /** Incremented by replay(): UI layers key on it to restart their original hero animations. */
  epoch: number;
  /** Stop the car is resting at. */
  arrived: string | null;
}

/** Explicit experience states (TRIPSIL_CONTENT_MOTION_MASTER §8), derived from the snapshot + hot values. */
export type JourneyMode =
  | "INITIAL_LOADING"
  | "HERO_REVEAL"
  | "HERO_READY"
  | "ENTER_JOURNEY"
  | "READY_FOR_FIRST_SCROLL"
  | "DRIVE_TO_NEXT_BOARD"
  | "DECELERATE_AND_STOP"
  | "REVEAL_SIDE_TEXT"
  | "PIXEL_ACTIVATION"
  | "PLAY_PRODUCT_ANIMATION"
  | "HOLD_COMPLETED_FRAME"
  | "EXIT_AND_RESUME"
  | "ENDING"
  | "REPLAYING";

/** Gate = point on the route where the car automatically stops for a feature presentation. */
export const GATES: { id: string; p: number }[] = FEATURES.filter((f) => f.stop)
  .map((f) => ({ id: f.id, p: f.t - STOP_LEAD }))
  .sort((a, b) => a.p - b.p);

/** Scroll (px) needed to leave a presentation — one deliberate gesture, not a hair trigger. */
const EXIT_INTENT_PX = 110;
/**
 * Stage 8: minimum travel before a gesture between boards starts a drive, so minor movements (a 1–2 px
 * trackpad nudge, a resting finger, an accidental touch drag) never advance the journey. A mouse-wheel
 * notch (~100 px), arrow key (200 px) or a deliberate swipe (~20 px of finger travel) passes at once.
 */
const START_INTENT_PX = 48;
/** Input pause after which a partial gesture is forgotten (s). */
const START_INTENT_RESET_S = 0.45;
/** Braking used to arrive at a stop (m/s²) — below MAX_DECEL so the stop is calm and controlled. */
const GATE_BRAKE = 3.0;
/** The presentation begins this close to the stop (m), while the car completes its last metres. */
const PRESENT_AT_M = 2.5;
/**
 * A presentation is only left by a NEW gesture: input must pause at least this long after it starts.
 * Continuous scrolling (or trackpad inertia) that carried the car here never skips the chapter.
 */
const GESTURE_GAP_S = 0.5;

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
  feature: null,
  featurePhase: "idle",
  arrived: null,
  finale: false,
  epoch: 0,
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
// The controller also runs in the semantic hero, before the 3D renderer is downloaded.
const MathUtils = {
  clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v)),
  damp: (from: number, to: number, lambda: number, dt: number) => from + (to - from) * (1 - Math.exp(-lambda * dt)),
};
const visibleAt = (p: number) => FEATURES.filter(f => p > f.t - BOARD_LEAD && p < f.t + BOARD_TRAIL).map(f => f.id).join(",");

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
  /** 0 = follow camera, 1 = closing pull-back framing (Stage 6). */
  endingBlend = 0;
  /** Set when the camera should snap instead of easing (e.g. replay). */
  cut = true;
  /** Simulated seconds since load (frame-rate independent; used for diagnostics). */
  elapsed = 0;
  frameDelta = 0;
  private entry: { from: number; time: number; duration: number } | null = null;
  /** The selected destination gets preparation priority, including a direct jump or a reversal. */
  get destination() { return this.seekGate; }

  /** Internal drive state. */
  private speed = 0;
  private boost = 0;
  private cruise = 0;
  /** Applied acceleration (progress/s²), jerk-limited. */
  private drive = 0;
  /** Metres per unit of progress (set by the scene from the road length) for the physical limits. */
  private metres = 618;
  /** Stops completed in the forward direction (re-armed when the car goes back before them). */
  private passed = new Set<string>();
  /** Stops the visitor backed out of: no automatic re-presentation until the car has moved away. */
  private suppressed = new Set<string>();
  /** Accumulated scroll during a presentation (+ forward / − back). */
  private exitIntent = 0;
  /** Accumulated travel of the current gesture between boards (see START_INTENT_PX). */
  private startIntent = 0;
  private startIntentAt = -Infinity;
  private exitDirection: "forward" | "back" = "forward";
  private resumedAt = -Infinity;
  private presentedAt = -Infinity;
  private lastInputAt = -Infinity;
  /** True once a pause in input has been seen during the current presentation. */
  private freshGesture = false;
  /** Simulated time at which the closing sequence began (input settle, like a presentation). */
  private finaleAt = -Infinity;

  get mode(): JourneyMode {
    const s = this.snapshot;
    if (!s.started) return !s.heroVisible ? "INITIAL_LOADING" : s.heroIntroDone && s.ready ? "HERO_READY" : "HERO_REVEAL";
    if (s.finale) return "ENDING";
    if (s.feature) {
      if (s.featurePhase === "exit") return "EXIT_AND_RESUME";
      if (s.featurePhase === "pixel") return "PIXEL_ACTIVATION";
      if (s.featurePhase === "demo") return "PLAY_PRODUCT_ANIMATION";
      if (s.featurePhase === "hold") return "HOLD_COMPLETED_FRAME";
      return "REVEAL_SIDE_TEXT";
    }
    if (this.introBlend < 1) return "ENTER_JOURNEY";
    const drive = this.seekDrive;
    if (drive && this.seekGate) return drive.t / drive.dur > 0.55 ? "DECELERATE_AND_STOP" : "DRIVE_TO_NEXT_BOARD";
    const next = this.nextGate();
    if (!next || this.progress >= END_AT) return "ENDING";
    const d = (next.p - this.progress) * this.metres;
    const v = this.speed * this.metres;
    if (d < (v * v) / (2 * GATE_BRAKE) + 1) return "DECELERATE_AND_STOP";
    return this.passed.size === 0 ? "READY_FOR_FIRST_SCROLL" : "DRIVE_TO_NEXT_BOARD";
  }

  /**
   * One intentional gesture = one board (§8): a smooth, deterministic drive to exactly one stop —
   * accelerating from the current speed and decelerating to rest at the board, never past it.
   * Arrival presents the board. Duration scales gently with distance (~3 s between neighbours).
   */
  private driveToGate(gate: { id: string; p: number }, direct = false) {
    markJourney("gesture-accepted-" + gate.id);
    markJourney("drive-begin-" + gate.id);
    this.passed.delete(gate.id);
    this.suppressed.delete(gate.id);
    this.boost = 0;
    if (this.snapshot.reducedMotion) {
      this.seekDrive = null;
      this.progress = gate.p;
      this.speed = this.drive = 0;
      this.cut = true;
      this.set({ arrived: gate.id });
      this.present(gate.id);
      return;
    }
    const delta = gate.p - this.progress;
    const dist = Math.abs(delta) * this.metres;
    // Header navigation can cover several boards in one concise cinematic move. Sequential gestures
    // retain the calmer neighbour-to-neighbour pacing.
    const dur = direct ? MathUtils.clamp(1.35 + dist / 70, 1.6, 4.2) : MathUtils.clamp(1.2 + dist / 26, 1.6, 3.6);
    const limit = 2.5 * Math.abs(delta);
    const m0 = Math.sign(this.speed) === Math.sign(delta) ? MathUtils.clamp(this.speed * dur, -limit, limit) : 0;
    this.seekDrive = { p0: this.progress, p1: gate.p, m0, m1: 0, t: 0, dur, v1: 0 };
    this.seekGate = gate.id;
    this.set({ arrived: null });
  }

  private previousGate(before: number) {
    let prev: { id: string; p: number } | null = null;
    for (const g of GATES) if (g.p < before - 1e-4) prev = g;
    return prev;
  }

  /** Progress at which the car rests for the closing sequence. */
  private finaleP() {
    const last = GATES[GATES.length - 1];
    return Math.min(END_AT - 0.01, last.p + FINALE_DISTANCE_M / this.metres);
  }

  /**
   * Stage 6: the car pulls away from the last board and rolls gently to rest (standing start, eased
   * stop — no harsh acceleration) while the camera pulls back and the closing message is revealed.
   */
  private beginFinale() {
    const p1 = this.finaleP();
    this.killSeek();
    this.boost = 0;
    this.finaleAt = this.elapsed;
    this.freshGesture = false;
    this.exitIntent = 0;
    this.set({ finale: true, focusedBoard: null, arrived: null });
    if (this.snapshot.reducedMotion) {
      this.progress = p1;
      this.speed = this.drive = 0;
      this.endingBlend = 1;
      this.cut = true;
      return;
    }
    this.seekDrive = { p0: this.progress, p1, m0: 0, m1: 0, t: 0, dur: FINALE_DRIVE_S, v1: 0 };
  }

  /** Reverse from the closing sequence: back to the last board, which presents again. */
  private leaveFinale() {
    const last = GATES[GATES.length - 1];
    this.set({ finale: false });
    this.driveToGate(last);
  }

  /**
   * Header "Download": jump straight to the closing download composition from anywhere in the journey
   * (the UI covers the cut with its transition veil). No travel, no waiting.
   */
  jumpToFinale() {
    this.entry = null;
    this.killSeek();
    for (const g of GATES) this.passed.add(g.id);
    this.suppressed.clear();
    this.progress = this.finaleP();
    this.speed = this.boost = this.drive = this.cruise = 0;
    this.introBlend = 1;
    this.focusBlend = 0;
    this.endingBlend = 1;
    this.exitIntent = 0;
    this.finaleAt = this.elapsed;
    this.cut = true;
    this.set({ started: true, playing: true, feature: null, featurePhase: "idle", focusedBoard: null, arrived: null, finale: true, hasScrolled: true });
  }

  /**
   * Replay the Journey: full reset to the original hero without reloading anything. Called by the UI
   * while its transition veil covers the screen. Cancels the controller's own tweens and drives, clears
   * every gate / gesture / presentation state, puts the car back at the start (Car.tsx resets its wheel
   * state on the new epoch) and snaps the camera to the hero orbit. UI layers keyed on `epoch` remount
   * and play their original hero animations again (logo, headline, Explore CTA, friends' messages).
   */
  replay() {
    markJourney("replay-reset");
    this.entry = null;
    this.killSeek();
    this.passed.clear();
    this.suppressed.clear();
    this.progress = 0;
    this.velocity = this.acceleration = 0;
    this.speed = this.boost = this.drive = this.cruise = 0;
    this.introBlend = 0;
    this.focusBlend = 0;
    this.endingBlend = 0;
    this.exitIntent = 0;
    this.startIntent = 0;
    this.exitDirection = "forward";
    this.freshGesture = false;
    this.presentedAt = this.resumedAt = this.lastInputAt = this.finaleAt = -Infinity;
    this.cut = true;
    this.set({
      started: false,
      playing: false,
      heroIntroDone: false,
      progress: 0,
      chapterIndex: 0,
      visibleBoards: visibleAt(0),
      focusedBoard: null,
      ended: false,
      hasScrolled: false,
      feature: null,
      featurePhase: "idle",
      arrived: null,
      finale: false,
      epoch: this.snapshot.epoch + 1,
    });
  }

  /**
   * Primary-header navigation by stable feature id. Any current presentation or finale is settled,
   * intermediate stops are skipped, and the existing car/camera/wheel pipeline drives to the selected
   * gate before the normal board presentation and sequential scroll interaction resume.
   */
  navigateToFeature(id: string) {
    const gate = GATES.find((g) => g.id === id);
    if (!gate) return;
    const s = this.snapshot;
    if ((s.feature === id && s.featurePhase !== "exit") || this.seekGate === id) return;

    this.entry = null;
    this.killSeek();
    this.suppressed.clear();
    this.passed.clear();
    for (const candidate of GATES) if (candidate.p < gate.p - 1e-5) this.passed.add(candidate.id);

    this.boost = this.drive = 0;
    this.exitIntent = this.startIntent = 0;
    this.freshGesture = false;
    this.exitDirection = "forward";
    this.lastInputAt = this.elapsed;
    this.set({
      started: true,
      playing: true,
      hasScrolled: true,
      feature: null,
      featurePhase: "idle",
      focusedBoard: null,
      arrived: null,
      finale: false,
    });

    if (this.introBlend < 1) {
      if (s.reducedMotion) {
        this.introBlend = 1;
        this.cut = true;
      } else this.entry = { from: this.introBlend, time: 0, duration: 0.95 };
    }

    if (Math.abs(gate.p - this.progress) <= 1e-4) {
      this.progress = gate.p;
      this.speed = 0;
      this.set({ arrived: id });
      this.present(id);
      return;
    }
    this.driveToGate(gate, true);
  }

  private nextGate() {
    for (const g of GATES) if (g.p > this.progress - 1e-5 && !this.passed.has(g.id)) return g;
    return null;
  }

  private present(id: string) {
    if (this.snapshot.feature) return;
    markJourney("drive-end-" + id);
    markJourney("board-reveal-begin-" + id);
    this.presentedAt = this.elapsed;
    this.freshGesture = false;
    this.exitIntent = 0;
    this.boost = Math.min(this.boost, 0);
    this.set({ feature: id, featurePhase: "reveal", focusedBoard: id });
  }

  /** Called by the presentation UI as its timeline advances. */
  setFeaturePhase(phase: "pixel" | "demo" | "hold", id = this.snapshot.feature) {
    const s = this.snapshot;
    if (id && s.feature === id && s.featurePhase !== "exit") {
      if (phase === "hold") markJourney("board-reveal-end-" + id);
      this.set({ featurePhase: phase });
    }
  }

  /**
   * Leave the presentation. forward = continue the journey (stop marked passed); back = dismiss it
   * and stay parked (no automatic re-presentation until the car has left the stop).
   */
  exitFeature(direction: "forward" | "back" = "forward") {
    const s = this.snapshot;
    if (!s.feature || s.featurePhase === "exit") return;
    this.exitDirection = direction;
    // Camera, focus and typography start returning now; the car stays held until finishFeature().
    this.set({ featurePhase: "exit", focusedBoard: null });
  }

  /** Called by the presentation UI when the exit choreography has finished (~0.7 s). */
  finishFeature() {
    const s = this.snapshot;
    if (!s.feature) return;
    const id = s.feature;
    this.exitIntent = 0;
    this.resumedAt = this.elapsed;
    if (this.exitDirection === "forward") {
      this.passed.add(id);
      this.set({ feature: null, featurePhase: "idle", arrived: null, playing: true });
      const next = this.nextGate();
      if (next) this.driveToGate(next); // exactly one board further
      else this.beginFinale(); // after the last board: the closing sequence
    } else {
      // Reverse: drive back to the previous board and present it (coherent previous-stop state).
      const here = GATES.find((g) => g.id === id)!;
      const prev = this.previousGate(here.p);
      this.set({ feature: null, featurePhase: "idle", playing: true });
      if (prev) this.driveToGate(prev);
      else this.suppressed.add(id); // first board: stay parked; a forward gesture presents it again
    }
  }

  /** Road length in metres covered by progress 0 → 1 (see three/path.ts TRAVEL_LENGTH). */
  setRouteLength(metres: number) {
    if (metres > 0) this.metres = metres;
  }
  /**
   * Programmatic travel (M09): a cubic Hermite drive from the current position AND speed to the target,
   * arriving at cruising speed — no stop at the start, no stop at the end, integrated in tick() with
   * the same dt as everything else (wheels/camera never see a timing mismatch).
   */
  private seekDrive: { p0: number; p1: number; m0: number; m1: number; t: number; dur: number; v1: number } | null = null;
  /** Board the current drive is heading to (presented on arrival). */
  private seekGate: string | null = null;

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
    this.set({ live: true, visibleBoards: visibleAt(this.progress) });
  }

  setReducedMotion(value: boolean) {
    this.set({ reducedMotion: value });
  }

  /** "Explore the Trip": camera moves to the car and cruising begins. */
  start() {
    if (this.snapshot.started || !this.snapshot.ready || !this.snapshot.live) return;
    const reduced = this.snapshot.reducedMotion;
    this.set({ started: true, playing: true });
    if (reduced) {
      this.introBlend = 1;
      this.cut = true;
    } else {
      this.entry = { from: this.introBlend, time: 0, duration: 3.2 };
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
    this.suppressed.clear();
    this.set({ arrived: null });
    this.progress = 0;
    this.speed = this.boost = this.drive = 0;
    this.cut = true;
  }

  /**
   * Scroll / swipe / arrow-key impulse in pixels (positive = forward).
   * Adds a temporary speed boost that decays back to cruise.
   */
  impulse(px: number, fresh = false) {
    const s = this.snapshot;
    if (!s.started) return;
    if (s.finale) {
      // Closing sequence: the page ends here (header navigation and the CTAs stay available). A fresh,
      // deliberate backward gesture (≥ EXIT_INTENT_PX) returns to the last board; forward input and
      // the momentum that carried the visitor here are absorbed.
      const gap = this.elapsed - this.lastInputAt;
      this.lastInputAt = this.elapsed;
      if (fresh || gap >= GESTURE_GAP_S) {
        this.freshGesture = true;
        this.exitIntent = 0;
      }
      if (!this.freshGesture || px >= 0) return;
      this.exitIntent += px;
      if (this.exitIntent <= -EXIT_INTENT_PX) {
        this.exitIntent = 0;
        this.freshGesture = false;
        this.leaveFinale();
      }
      return;
    }
    if (s.feature) {
      // During a presentation scroll decides when to continue — after the arrival has settled.
      const gap = this.elapsed - this.lastInputAt;
      this.lastInputAt = this.elapsed;
      if (s.featurePhase === "exit") return;
      if (!this.freshGesture) {
        if (!fresh && gap < GESTURE_GAP_S) return;
        this.freshGesture = true;
      }
      if (Math.sign(px) !== Math.sign(this.exitIntent)) this.exitIntent = 0;
      this.exitIntent += px;
      if (!s.hasScrolled) this.set({ hasScrolled: true });
      if (this.exitIntent >= EXIT_INTENT_PX) this.exitFeature("forward");
      else if (this.exitIntent <= -EXIT_INTENT_PX) this.exitFeature("back");
      return;
    }
    // Resting at a stop the visitor backed out of: a forward scroll presents it again.
    if (s.arrived && px > 0 && this.suppressed.has(s.arrived)) {
      this.suppressed.delete(s.arrived);
      this.present(s.arrived);
      return;
    }
    if (!s.hasScrolled) this.set({ hasScrolled: true });
    // A drive to a board is in progress: the rest of this gesture (and its inertia) is absorbed.
    if (this.seekDrive && this.seekGate) {
      const newInput = fresh || this.elapsed - this.lastInputAt >= GESTURE_GAP_S;
      this.lastInputAt = this.elapsed;
      if (newInput && Math.abs(px) >= START_INTENT_PX && Math.sign(px) !== Math.sign(this.seekDrive.p1 - this.progress)) {
        const target = px < 0 ? this.previousGate(this.progress) : GATES.find(g => g.p > this.progress + 1e-4);
        if (target) this.driveToGate(target);
      }
      return;
    }
    const target = px > 0 ? this.nextGate() : this.previousGate(this.progress);
    if (target) {
      this.lastInputAt = this.elapsed;
      // Ignore minor movements: a drive starts only once this gesture has travelled START_INTENT_PX.
      if (this.elapsed - this.startIntentAt > START_INTENT_RESET_S || Math.sign(px) !== Math.sign(this.startIntent)) this.startIntent = 0;
      this.startIntentAt = this.elapsed;
      this.startIntent += px;
      if (Math.abs(this.startIntent) < START_INTENT_PX) return;
      this.startIntent = 0;
      this.driveToGate(target);
      return;
    }
    // Past the last board (ending stretch) or before the first one going back: plain speed control.
    this.killSeek();
    if (s.focusedBoard) this.clearFocus();
    this.boost = MathUtils.clamp(this.boost + px * SCROLL_GAIN, -MAX_REVERSE, MAX_BOOST);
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
    this.cut = true;
    this.set({ focusedBoard: null });
  }

  goToChapter(index: number) {
    const chapter = CHAPTERS[index];
    if (chapter) this.goTo(chapter.start);
  }

  /** Open / close a feature board. Opening eases the car to a stop; closing resumes. */
  focusBoard(id: string) {
    const f = FEATURES.find((x) => x.id === id);
    if (!f?.stop) return; // placeholder displays (destinations not built yet) are not interactive
    const s = this.snapshot;
    if (s.feature === id) return this.exitFeature("forward");
    const gate = GATES.find((g) => g.id === id)!;
    // Optional click on a board: controlled drive to its stop; arrival presents it.
    if (!s.feature && Math.abs(gate.p - this.progress) > 1e-4) this.driveToGate(gate);
    else if (!s.feature) this.present(id);
  }

  clearFocus() {
    if (this.snapshot.feature) return this.exitFeature("forward"); // Esc: continue the journey
    this.set({ focusedBoard: null });
  }

  private killSeek() {
    this.seekDrive = null;
    this.seekGate = null;
  }

  /** Advance one frame. Must run before anything reads hot values. */
  tick(dt: number) {
    if (dt <= 0) return;
    this.elapsed += dt;
    const s = this.snapshot;
    if (!s.started) return;
    if (this.entry) {
      const e = this.entry;
      e.time = Math.min(e.duration, e.time + dt);
      const x = e.time / e.duration;
      const eased = x < 0.5 ? 4*x*x*x : 1 - (-2*x + 2)**3 / 2;
      this.introBlend = e.from + (1 - e.from) * eased;
      if (x >= 1) this.entry = null;
    }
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
        if (this.seekGate) {
          // Arrived at the intended board: automatic presentation.
          const id = this.seekGate;
          this.seekGate = null;
          this.boost = 0;
          this.set({ arrived: id });
          this.present(id);
        }
      }
    } else if (s.started) {
      const holding = !!s.focusedBoard || !!s.feature || s.finale;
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
      if (gate && !s.feature && !this.suppressed.has(gate.id) && (gate.p - this.progress) * this.metres < PRESENT_AT_M) this.present(gate.id);
      if (gate && this.progress >= gate.p - 1e-6) {
        this.progress = gate.p;
        this.speed = this.boost = this.drive = 0;
        if (s.arrived !== gate.id) this.set({ arrived: gate.id });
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
    for (const g of GATES) {
      if (this.passed.has(g.id) && this.progress < g.p - 0.02) this.passed.delete(g.id);
      if (this.suppressed.has(g.id) && this.progress < g.p - 0.01) this.suppressed.delete(g.id);
    }
    this.exitIntent = MathUtils.damp(this.exitIntent, 0, 1.2, dt);

    this.velocity = (this.progress - prev) / dt;
    this.acceleration = MathUtils.damp(this.acceleration, (this.velocity - prevVelocity) / dt, 4, dt);
    this.focusBlend = MathUtils.damp(this.focusBlend, s.focusedBoard ? 1 : 0, s.reducedMotion ? 12 : 2.4, dt);
    // Closing pull-back: slow and continuous across the finale drive; instant with reduced motion.
    this.endingBlend = s.reducedMotion ? (s.finale ? 1 : 0) : MathUtils.damp(this.endingBlend, s.finale ? 1 : 0, s.finale ? 0.75 : 2.2, dt);

    const p = this.progress;
    let chapterIndex = 0;
    for (let i = 0; i < CHAPTERS.length; i++) if (p + 0.001 >= CHAPTERS[i].start) chapterIndex = i;
    const visibleBoards = p === prev && s.progress === Math.round(p * 1000) / 1000 ? s.visibleBoards : visibleAt(p);

    this.set({
      progress: Math.round(p * 1000) / 1000,
      chapterIndex,
      visibleBoards,
      ended: s.started && p >= END_AT,
    });
  }
}

export const journey = new JourneyController();
