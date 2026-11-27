"use client";

import { useEffect } from "react";
import Header, { DOWNLOAD_EVENT } from "./ui/Header";
import TripPlanner from "./home/chapters/TripPlanner";
import { BeyondTheTrip, ChatChapter, MeetTripsil, PhotoSharing, SplitExpenses } from "./home/chapters/Pillars";
import Finale from "./home/Finale";
import { StoreButtons } from "./home/ui";

/**
 * Conventional homepage (H-brief §12/§22): the same content as the cinematic journey as one normally
 * scrolling document — no WebGL needed. Used when the visitor chooses "standard page", when WebGL is
 * unavailable, and as the reading-first alternative. Chapter ids double as deep-link anchors.
 */
export default function StandardHome({ reason }: { reason: "chosen" | "no-webgl" }) {
  useEffect(() => {
    document.documentElement.classList.add("standard-view");
    const onDownload = () => document.getElementById("download")?.scrollIntoView({ behavior: "smooth" });
    window.addEventListener(DOWNLOAD_EVENT, onDownload);
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    return () => {
      document.documentElement.classList.remove("standard-view");
      window.removeEventListener(DOWNLOAD_EVENT, onDownload);
    };
  }, []);

  return (
    <div className="bg-white text-navy">
      <Header standard />
      <section className="relative overflow-hidden bg-[radial-gradient(120%_80%_at_50%_0%,#eaf3ff_0%,#ffffff_60%)] pt-16 lg:pt-[72px]">
        <div className="mx-auto w-full max-w-[1200px] px-6 py-24 text-center sm:px-10 sm:py-32">
          <h1 className="text-[clamp(44px,7vw,92px)] font-bold leading-[1.02] tracking-[-0.035em]">
            Beyond the <span className="text-blue">Trip</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[40ch] text-[18px] font-medium leading-relaxed text-navy/70 sm:text-[21px]">
            Plan trips. Split everyday expenses. Share photos. Stay connected.
          </p>
          <StoreButtons className="mt-10 justify-center" />
          <p className="mt-8 text-[14px] font-medium text-navy/55">
            {reason === "no-webgl" ? "The cinematic journey needs WebGL, which isn't available here — this is the full homepage." : "You're viewing the standard homepage."}{" "}
            {reason === "chosen" && (
              <a href="/" className="font-semibold text-blue underline-offset-4 hover:underline">
                Take the cinematic journey instead
              </a>
            )}
          </p>
        </div>
      </section>
      <main>
        <div id="meet">
          <MeetTripsil />
        </div>
        <div id="planner">
          <TripPlanner />
        </div>
        <div id="split">
          <SplitExpenses />
        </div>
        <div id="photos">
          <PhotoSharing />
        </div>
        <div id="chat">
          <ChatChapter />
        </div>
        <div id="everyday">
          <BeyondTheTrip />
        </div>
        <Finale />
      </main>
    </div>
  );
}
