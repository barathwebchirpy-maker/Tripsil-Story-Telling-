import type { ReactNode } from "react";
import { Eyebrow, H2, Icon, Lead, Section } from "../ui";

/**
 * H02 skeleton chapters. Copy is the Tripsil 2.0 client brief's headline + feature inventory only;
 * the distinct per-chapter layouts (transactions/balances, editorial photo grid, conversation-led)
 * and real app screens arrive in H04. Each skeleton says so visibly.
 */

function Pending() {
  return (
    <p className="mt-10 inline-flex items-center gap-2 rounded-full border border-dashed border-navy/20 px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-navy/45">
      Full chapter layout &amp; app screens in progress
    </p>
  );
}

function Points({ items }: { items: { icon: Parameters<typeof Icon>[0]["name"]; title: string; body: ReactNode }[] }) {
  return (
    <ul className="mt-12 grid gap-x-10 gap-y-8 md:grid-cols-2">
      {items.map((p) => (
        <li key={p.title} className="flex gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue/10 text-blue">
            <Icon name={p.icon} />
          </span>
          <span>
            <span className="block text-[18px] font-bold tracking-[-0.01em] text-navy">{p.title}</span>
            <span className="mt-1 block text-[15px] font-medium leading-relaxed text-navy/65">{p.body}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MeetTripsil() {
  return (
    <div className="text-navy">
      <Section>
        <Eyebrow>Chapter 01 · Meet Tripsil</Eyebrow>
        <H2>One app for the entire trip — and everyday life with friends.</H2>
        <Lead>Tripsil connects trip planning, expense splitting, photo sharing and messaging in one platform.</Lead>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "route" as const, t: "Plans scattered everywhere", s: "Trip Planner", b: "One shared, day-by-day itinerary." },
            { icon: "wallet" as const, t: "Who owes what?", s: "Split Expenses", b: "Shared bills and balances, on trips and at home." },
            { icon: "image" as const, t: "Photos lost in threads", s: "Photo Sharing", b: "Shared albums you choose who can see." },
            { icon: "chat" as const, t: "Conversations all over", s: "Chat", b: "Direct and group chats next to the plans." },
          ].map((c) => (
            <article key={c.s} className="rounded-3xl bg-blush p-6">
              <p className="text-[13px] font-semibold text-navy/50">{c.t}</p>
              <span className="mt-5 grid h-11 w-11 place-items-center rounded-2xl bg-white text-blue">
                <Icon name={c.icon} />
              </span>
              <h3 className="mt-4 text-[20px] font-bold">{c.s}</h3>
              <p className="mt-1 text-[15px] font-medium text-navy/65">{c.b}</p>
            </article>
          ))}
        </div>
        <Pending />
      </Section>
    </div>
  );
}

export function SplitExpenses() {
  return (
    <div className="text-navy">
      <Section>
        <Eyebrow>Chapter 03 · Split Expenses</Eyebrow>
        <H2>Split bills, not friendships.</H2>
        <Lead>Track shared expenses, see who owes what and settle up — whether you are traveling or just sharing everyday bills.</Lead>
        <Points
          items={[
            { icon: "wallet", title: "Trips, groups or one person", body: "Add expenses within trips, standalone expense groups or directly with another person." },
            { icon: "users", title: "Split your way", body: "Multiple payers and participants, equal and percentage splits, and individually allocated amounts." },
            { icon: "route", title: "Multiple currencies", body: "Track expenses and balances across currencies and see totals by currency." },
            { icon: "check", title: "Who owes whom", body: "See balances, simplify group debts and record settlements as people settle up." },
            { icon: "clip", title: "Receipts attached", body: "Attach receipts and supporting files to expenses." },
            { icon: "calendar", title: "Everyday, not just travel", body: "Shared bills, meals, rent and outings — no trip needed." },
          ]}
        />
        <Pending />
      </Section>
    </div>
  );
}

export function PhotoSharing() {
  return (
    <div className="text-navy">
      <Section>
        <Eyebrow>Chapter 04 · Photo Sharing</Eyebrow>
        <H2>Your memories deserve more than a group chat.</H2>
        <Lead>Collect everyone&apos;s photos in shared albums and choose who can see them.</Lead>
        <Points
          items={[
            { icon: "image", title: "Trip or standalone albums", body: "Create albums linked to a trip, or on their own." },
            { icon: "users", title: "You choose who sees them", body: "Share photos with selected participants rather than automatically with everyone." },
            { icon: "check", title: "Original quality", body: "Upload and preserve original-quality photos, with optimized previews for browsing." },
            { icon: "search", title: "Revisit the moments", body: "Browse albums, zoom in and revisit past memories — organized, not buried in threads." },
          ]}
        />
        <Pending />
      </Section>
    </div>
  );
}

export function ChatChapter() {
  return (
    <div className="text-navy">
      <Section>
        <Eyebrow>Chapter 05 · Chat</Eyebrow>
        <H2>Stay connected, wherever life takes you.</H2>
        <Lead>Keep conversations close to the plans, expenses and memories they belong to — the same friends who asked &ldquo;Bro, can we plan a trip?&rdquo;.</Lead>
        <Points
          items={[
            { icon: "chat", title: "Direct and group chats", body: "Chat directly with friends or in trip and group conversations." },
            { icon: "route", title: "In context", body: "Open the relevant conversation from a trip, an expense or a photo album." },
            { icon: "note", title: "Message controls", body: "Send, edit, copy and delete messages where permitted, with unread indicators." },
          ]}
        />
        <Pending />
      </Section>
    </div>
  );
}

export function BeyondTheTrip() {
  return (
    <div className="text-navy">
      <Section tone="blush">
        <Eyebrow>Chapter 06 · Beyond the Trip</Eyebrow>
        <H2>The trip ends. Tripsil doesn&apos;t.</H2>
        <Lead>Friends, roommates and colleagues use the same app for everyday life — expenses, albums and conversations without creating a trip.</Lead>
        <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {["Coffee with friends", "Restaurant bills", "Shopping", "Birthdays", "Roommate expenses", "Shared memories"].map((x) => (
            <li key={x} className="rounded-2xl bg-white px-4 py-5 text-center text-[15px] font-semibold text-navy/80">
              {x}
            </li>
          ))}
        </ul>
        <Pending />
      </Section>
    </div>
  );
}
