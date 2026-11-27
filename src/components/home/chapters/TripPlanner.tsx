"use client";

import { useState } from "react";
import { Eyebrow, H2, Icon, Illustrative, Lead, Phone, Section } from "../ui";

/**
 * Chapter 02 — Trip Planner (H03 portal benchmark).
 * Copy: Tripsil 2.0 client brief §03 (feature inventory: planning) and its suggested headline.
 * Visuals: labelled illustrative mockups until the real 2.0 screens are supplied (see H01 §6).
 * Not claimed: Google Maps integration, "one link / no sign-up", timing claims (unverified V1 copy).
 */

type Item = { time: string; kind: "plane" | "bed" | "bus" | "ticket" | "briefcase" | "plus"; title: string; detail: string };

/** Fictional sample trip used only by the illustrative demo. */
const DAYS: { label: string; place: string; items: Item[] }[] = [
  {
    label: "Day 1",
    place: "Lisbon",
    items: [
      { time: "09:40", kind: "plane", title: "Flight to Lisbon", detail: "Arrive 12:55 · Terminal 1" },
      { time: "14:00", kind: "bed", title: "Hotel check-in", detail: "Alfama · 3 nights" },
      { time: "17:30", kind: "ticket", title: "Tram 28 & viewpoints", detail: "Activity · whole group" },
    ],
  },
  {
    label: "Day 2",
    place: "Sintra",
    items: [
      { time: "08:15", kind: "bus", title: "Train to Sintra", detail: "Transport · Rossio station" },
      { time: "10:30", kind: "ticket", title: "Pena Palace", detail: "Activity · tickets attached" },
      { time: "19:00", kind: "plus", title: "Dinner by the sea", detail: "Custom item" },
    ],
  },
  {
    label: "Day 3",
    place: "Porto",
    items: [
      { time: "09:00", kind: "bus", title: "Train to Porto", detail: "Transport · second destination" },
      { time: "13:00", kind: "briefcase", title: "Client lunch", detail: "Meeting · Ribeira" },
      { time: "16:30", kind: "bed", title: "Guesthouse check-in", detail: "Hotel · 2 nights" },
    ],
  },
];

function TimelineDemo() {
  const [day, setDay] = useState(0);
  const d = DAYS[day];
  return (
    <Illustrative>
      <Phone>
        <div className="flex h-full flex-col px-4 pb-5 pt-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-navy/45">Portugal with friends</p>
          <p className="mt-1 text-[20px] font-bold tracking-[-0.02em] text-navy">Lisbon → Porto</p>
          <div role="tablist" aria-label="Itinerary days" className="mt-4 flex gap-1.5">
            {DAYS.map((x, i) => (
              <button
                key={x.label}
                type="button"
                role="tab"
                aria-selected={i === day}
                onClick={() => setDay(i)}
                className={`flex-1 rounded-xl px-2 py-2 text-[12px] font-semibold transition-colors ${
                  i === day ? "bg-blue text-white" : "bg-white text-navy/60 hover:text-navy"
                }`}
              >
                {x.label}
                <span className="block text-[10px] font-medium opacity-75">{x.place}</span>
              </button>
            ))}
          </div>
          <ol className="relative mt-5 flex-1 space-y-3 before:absolute before:bottom-2 before:left-[19px] before:top-2 before:w-px before:bg-navy/10">
            {d.items.map((it) => (
              <li key={it.title} className="relative flex items-start gap-3">
                <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-blue shadow-[0_4px_14px_-8px_rgba(27,51,94,0.5)]">
                  <Icon name={it.kind} className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1 rounded-2xl bg-white px-3.5 py-2.5 shadow-[0_6px_20px_-14px_rgba(27,51,94,0.45)]">
                  <span className="block text-[11px] font-semibold text-blue">{it.time}</span>
                  <span className="block truncate text-[14px] font-semibold text-navy">{it.title}</span>
                  <span className="block truncate text-[12px] font-medium text-navy/55">{it.detail}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </Phone>
    </Illustrative>
  );
}

function SearchDemo() {
  return (
    <Illustrative>
      <div className="mx-auto w-full max-w-[420px] rounded-[28px] bg-white p-5 shadow-[0_30px_70px_-40px_rgba(27,51,94,0.55)]">
        <div className="flex items-center gap-2.5 rounded-2xl border border-navy/10 px-4 py-3">
          <Icon name="search" className="h-5 w-5 text-navy/40" />
          <span className="text-[15px] font-medium text-navy">Livraria Le</span>
          <span className="h-5 w-px animate-pulse bg-blue" />
        </div>
        <ul className="mt-3 divide-y divide-navy/5">
          {[
            ["Livraria Lello", "Bookshop · Porto"],
            ["Livraria Lello & Irmão", "Rua das Carmelitas, Porto"],
          ].map(([a, b]) => (
            <li key={a} className="flex items-center gap-3 py-3">
              <Icon name="pin" className="h-5 w-5 text-blue" />
              <span>
                <span className="block text-[14px] font-semibold text-navy">{a}</span>
                <span className="block text-[12px] font-medium text-navy/50">{b}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-navy/40">Nearby</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {["Café", "Viewpoint", "Market"].map((x) => (
            <span key={x} className="rounded-xl bg-blush px-3 py-2.5 text-center text-[12px] font-semibold text-navy/70">
              {x}
            </span>
          ))}
        </div>
        <button type="button" tabIndex={-1} className="mt-4 w-full rounded-xl bg-blue py-3 text-[14px] font-semibold text-white">
          Add to Day 3
        </button>
      </div>
    </Illustrative>
  );
}

const ITEM_TYPES: { icon: "plane" | "bed" | "bus" | "ticket" | "briefcase" | "plus"; label: string }[] = [
  { icon: "plane", label: "Flights" },
  { icon: "bed", label: "Hotels" },
  { icon: "bus", label: "Transport" },
  { icon: "ticket", label: "Activities" },
  { icon: "briefcase", label: "Meetings" },
  { icon: "plus", label: "Your own items" },
];

export default function TripPlanner() {
  return (
    <div className="text-navy">
      {/* 1 — Chapter opening: timeline-led composition. */}
      <Section className="pt-6 sm:pt-10">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <Eyebrow>Chapter 02 · Trip Planner</Eyebrow>
            <H2>Every destination. One itinerary.</H2>
            <Lead>From a weekend getaway to a multi-city adventure, keep your entire journey organized in a single timeline.</Lead>
            <ul className="mt-8 flex flex-wrap gap-2.5">
              {["Solo or with your group", "One or many destinations", "Day by day"].map((x) => (
                <li key={x} className="rounded-full bg-blush px-4 py-2 text-[14px] font-semibold text-navy/80">
                  {x}
                </li>
              ))}
            </ul>
            <p className="mt-10 text-[14px] font-medium text-navy/50">Try it: switch days in the itinerary.</p>
          </div>
          <TimelineDemo />
        </div>
      </Section>

      {/* 2 — Itinerary items. */}
      <Section tone="blush">
        <div className="max-w-[760px]">
          <Eyebrow>Day-by-day timeline</Eyebrow>
          <H2>Everything the trip needs, in order.</H2>
          <Lead>Add flights, hotels, transport, activities, meetings and your own items. Organize dates and times, reorder items and manage destinations as plans change.</Lead>
        </div>
        <ul className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {ITEM_TYPES.map((t) => (
            <li key={t.label} className="rounded-3xl bg-white px-5 py-6 shadow-[0_18px_40px_-30px_rgba(27,51,94,0.5)]">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue/10 text-blue">
                <Icon name={t.icon} />
              </span>
              <span className="mt-4 block text-[16px] font-semibold">{t.label}</span>
            </li>
          ))}
        </ul>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          <div className="flex gap-4">
            <Icon name="route" className="h-7 w-7 shrink-0 text-blue" />
            <p className="text-[16px] font-medium leading-relaxed text-navy/70">
              <span className="font-semibold text-navy">Single or multiple destinations.</span> Plan one city or several in one unified, day-by-day timeline.
            </p>
          </div>
          <div className="flex gap-4">
            <Icon name="calendar" className="h-7 w-7 shrink-0 text-blue" />
            <p className="text-[16px] font-medium leading-relaxed text-navy/70">
              <span className="font-semibold text-navy">See what is next.</span> Home shows your upcoming and recent trips, and what comes next on each.
            </p>
          </div>
        </div>
      </Section>

      {/* 3 — Places. */}
      <Section>
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <SearchDemo />
          <div>
            <Eyebrow>Discover places</Eyebrow>
            <H2>Find places worth adding.</H2>
            <Lead>Search for locations with autocomplete and discover places nearby — then add them to the right day of the plan.</Lead>
          </div>
        </div>
      </Section>

      {/* 4 — Coordination. */}
      <Section tone="blush">
        <div className="max-w-[760px]">
          <Eyebrow>Plan together</Eyebrow>
          <H2>One plan the whole group can work on.</H2>
          <Lead>Create a trip on your own or invite your travel companions and coordinate the plan together.</Lead>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {[
            { icon: "check" as const, title: "Tasks", body: "Create tasks and assign them to travelers. See your own tasks and everyone else's." },
            { icon: "note" as const, title: "Notes & links", body: "Keep trip notes and useful links in one place instead of scattered across chats." },
            { icon: "clip" as const, title: "Files", body: "Attach supporting files to itinerary items, tasks, notes and expenses." },
          ].map((c) => (
            <article key={c.title} className="rounded-3xl bg-white p-7 shadow-[0_18px_40px_-30px_rgba(27,51,94,0.5)]">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue/10 text-blue">
                <Icon name={c.icon} />
              </span>
              <h3 className="mt-5 text-[20px] font-bold tracking-[-0.01em]">{c.title}</h3>
              <p className="mt-2 text-[15px] font-medium leading-relaxed text-navy/65">{c.body}</p>
            </article>
          ))}
        </div>
      </Section>

      {/* 5 — Offline + connected experience. */}
      <Section>
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="flex gap-5">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-navy text-white">
              <Icon name="offline" />
            </span>
            <div>
              {/* Client brief lists offline itineraries; the V1 About page called offline mode "in development" — confirm before launch. */}
              <h3 className="text-[24px] font-bold tracking-[-0.02em]">Ready when the signal isn&apos;t.</h3>
              <p className="mt-2 text-[16px] font-medium leading-relaxed text-navy/65">Access your itineraries offline.</p>
            </div>
          </div>
          <div className="flex gap-5">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-blue text-white">
              <Icon name="users" />
            </span>
            <div>
              <h3 className="text-[24px] font-bold tracking-[-0.02em]">Part of the whole trip.</h3>
              <p className="mt-2 text-[16px] font-medium leading-relaxed text-navy/65">
                Open the trip&apos;s expenses, photos and conversations from the same connected trip experience.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {[
                  ["wallet", "Expenses"],
                  ["image", "Photos"],
                  ["chat", "Chat"],
                ].map(([i, l]) => (
                  <li key={l} className="inline-flex items-center gap-2 rounded-full border border-navy/10 px-3.5 py-1.5 text-[13px] font-semibold text-navy/70">
                    <Icon name={i as "wallet" | "image" | "chat"} className="h-4 w-4 text-blue" />
                    {l}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}
