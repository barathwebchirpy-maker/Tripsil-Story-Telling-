"use client";

import { useEffect, useState } from "react";
import { useJourney } from "@/journey/useJourney";
import { Avatar, FRIENDS, type FriendId } from "../people";

/**
 * Floating chat notifications around the hero car.
 * Supplementary only: LEFT → RIGHT → LEFT → RIGHT, small bubbles in the negative
 * space beside the car, never over the headline, car or CTA. Loops with a pause.
 */

interface Note {
  from: FriendId;
  text: string;
  side: "left" | "right";
  /** Vertical position (% of viewport height) on desktop / mobile. */
  top: number;
  topMobile: number;
}

const NOTES: Note[] = [
  { from: "arun", text: "Bro, can we plan a trip?", side: "left", top: 35, topMobile: 31 },
  { from: "priya", text: "This weekend?", side: "right", top: 42, topMobile: 37 },
  { from: "kavin", text: "I’m in!", side: "left", top: 55, topMobile: 63 },
  { from: "nila", text: "Let’s plan it on Tripsil!", side: "right", top: 62, topMobile: 69 },
];

const FIRST_DELAY = 0; // the hero timeline already waits until its conversation beat (2.4 s)
const INTERVAL = 1700;
const END_PAUSE = 3600;
const RESTART_GAP = 1400;

/**
 * Number of messages that have appeared in the current cycle (0–4), and whether the cycle is fading out.
 * Reduced motion: a static conversation (the final state of the sequence), no timers or looping.
 */
function useSequence(active: boolean, reduced: boolean) {
  const [count, setCount] = useState(0);
  const [clearing, setClearing] = useState(false);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (reduced) {
      setCount(NOTES.length);
      setClearing(false);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    setCount(0);
    setClearing(false);
    NOTES.forEach((_, i) => timers.push(setTimeout(() => setCount(i + 1), FIRST_DELAY + i * INTERVAL)));
    const end = FIRST_DELAY + (NOTES.length - 1) * INTERVAL + END_PAUSE;
    timers.push(setTimeout(() => setClearing(true), end));
    timers.push(setTimeout(() => setCycle((c) => c + 1), end + RESTART_GAP));
    return () => timers.forEach(clearTimeout);
  }, [active, reduced, cycle]);

  return { count, clearing };
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return mobile;
}

export default function ChatNotifications() {
  const started = useJourney((s) => s.started);
  const heroIntroDone = useJourney((s) => s.heroIntroDone);
  const reduced = useJourney((s) => s.reducedMotion);
  const mobile = useIsMobile();
  const { count, clearing } = useSequence(heroIntroDone && !started, reduced);
  // Older notifications fade as newer replies arrive.
  const maxVisible = mobile ? 2 : 3;

  return (
    <div aria-hidden className={`chat-layer pointer-events-none fixed inset-0 z-20 ${started ? "chat-layer-out" : ""}`}>
      {NOTES.map((n, i) => {
        const appeared = i < count;
        const stale = count - i > maxVisible;
        const visible = appeared && !stale && !clearing;
        const mine = n.side === "right";
        return (
          <div
            key={n.from}
            data-side={n.side}
            data-state={visible ? "in" : appeared ? "out" : "pending"}
            className="chat-note absolute"
            style={{
              top: `${mobile ? n.topMobile : n.top}%`,
              [n.side]: "var(--chat-inset)",
            }}
          >
            <div className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
              <Avatar id={n.from} size={mobile ? 22 : 28} />
              <div
                className={`rounded-[18px] px-3.5 py-2 shadow-[0_8px_24px_-12px_rgba(27,51,94,0.35)] sm:px-4 sm:py-2.5 ${
                  mine ? "rounded-br-[6px] bg-blue text-white" : "rounded-bl-[6px] bg-white text-navy"
                }`}
              >
                <div className={`text-[10px] font-semibold sm:text-[11px] ${mine ? "text-white/70" : "text-navy/45"}`}>{FRIENDS[n.from].name}</div>
                <div className="whitespace-nowrap text-[12.5px] font-medium leading-snug sm:text-[14px]">{n.text}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
