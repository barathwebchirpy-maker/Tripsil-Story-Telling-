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
  MAX_BOOST,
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
}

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
  private seekTween: gsap.core.Tween | null = null;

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
    this.progress = 0;
    this.speed = this.boost = 0;
    this.cut = true;
  }

  /**
   * Scroll / swipe / arrow-key impulse in pixels (positive = forward).
   * Adds a temporary speed boost that decays back to cruise.
   */
  impulse(px: number) {
    const s = this.snapshot;
    if (!s.started) return;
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
    this.seekTween = gsap.to(this, {
      progress: p,
      duration,
      ease: "power2.inOut",
      onComplete: () => {
        this.seekTween = null;
        this.speed = 0;
      },
    });
  }

  /** Jump directly (progress-bar scrubbing). */
  seek(p: number) {
    this.killSeek();
    this.boost = 0;
    this.speed = 0;
    this.progress = clamp01(p);
    this.set({ focusedBoard: null });
  }

  goToChapter(index: number) {
    const chapter = CHAPTERS[index];
    if (chapter) this.goTo(chapter.start);
  }

  /** Open / close a feature board. Opening eases the car to a stop; closing resumes. */
  focusBoard(id: string) {
    this.set({ focusedBoard: this.snapshot.focusedBoard === id ? null : id });
  }

  clearFocus() {
    this.set({ focusedBoard: null });
  }

  private killSeek() {
    this.seekTween?.kill();
    this.seekTween = null;
  }

  /** Advance one frame. Must run before anything reads hot values. */
  tick(dt: number) {
    if (dt <= 0) return;
    this.elapsed += dt;
    const s = this.snapshot;
    const prev = this.progress;
    const prevVelocity = this.velocity;

    if (s.started && !this.seekTween) {
      const holding = !!s.focusedBoard;
      const cruiseTarget = s.playing && !holding && this.progress < 1 ? 1 : 0;
      this.cruise = MathUtils.damp(this.cruise, cruiseTarget, cruiseTarget > this.cruise ? CRUISE_EASE_IN : CRUISE_EASE_OUT, dt);
      this.boost = MathUtils.damp(this.boost, 0, holding ? 8 : BOOST_DECAY, dt);

      const cruiseSpeed = CRUISE_SPEED * (s.reducedMotion ? 0.6 : 1);
      const target = cruiseSpeed * this.cruise + this.boost;
      this.speed = MathUtils.damp(this.speed, target, ACCELERATION, dt);
      this.progress += this.speed * dt;

      if (this.progress >= 1) {
        this.progress = 1;
        this.speed = Math.min(this.speed, 0);
        this.boost = Math.min(this.boost, 0);
      } else if (this.progress <= 0) {
        this.progress = 0;
        this.speed = Math.max(this.speed, 0);
        this.boost = Math.max(this.boost, 0);
      }
    }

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
