"use client";

import type { CSSProperties, ReactNode } from "react";
import type { WidgetKind } from "@/journey/config";
import { ASSETS } from "@/assets";
import {
  APP,
  Art,
  Avatar,
  AvatarStack,
  BalanceRow,
  Bubble,
  Card,
  DateChip,
  DetailBar,
  ExpenseRow,
  Fabs,
  Icon,
  Module,
  PHOTO,
  Screen,
  Seg,
  SystemNote,
  ThumbRow,
  TopBar,
  box,
  type Friend,
} from "./appUI";

/**
 * Board content for the seven feature boards (TRIPSIL_CONTENT_MOTION_MASTER §6–§7).
 *
 * The supplied screenshots are references, not raw material: every board shows complete, recreated
 * Tripsil screens (appUI.tsx) built from them — same layout, components and colours — filled with one
 * consistent demo story. The viewer ("You") is Arun; Priya, Kavin and Nila are the group; USD.
 * Screens whose feature has no source screenshot (itinerary, item types, friends joined, tasks, notes,
 * files, offline itinerary, photo viewer, share picker, albums, split detail, settle up, birthday album,
 * group chat card) are reconstructed in the same visual language from the client brief's verified
 * feature list. Per client direction (Nov 2026) no visitor-facing "illustrative"/"demo" labels are
 * shown; this inventory, STAGE-1-2-REPORT.md and SCREEN-REQUEST.md are the internal record. Replace
 * each reconstruction with the real screen once supplied. Layouts are in board pixels (1000 × 600)
 * on the active Tripsil-blue surface. No device frames.
 */

const MEMBERS = "You, Priya, Kavin, Nila";

function Head({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[17px] font-bold tracking-[-0.01em]">{title}</span>
      {right}
    </div>
  );
}

function Label({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <p className="text-[11px] font-bold" style={{ color: APP.navy, ...style }}>
      {children}
    </p>
  );
}

/* ======================= Board 01 — Meet Tripsil (animated benchmark) ======================= */

/** Final (completed) positions; the motion timeline animates into these. */
export const MEET_LAYOUT = {
  trips: box(48, 36, 266, 262),
  photos: box(48, 318, 266, 222),
  home: box(352, 24, 296, 494),
  expenses: box(686, 36, 266, 140),
  chat: box(686, 196, 266, 344),
} as const;

function HomeScreen({ style, className }: { style: CSSProperties; className?: string }) {
  return (
    <Screen style={style} className={className} tab="Home">
      <TopBar logo={ASSETS.logo?.src} />
      <div className="relative mt-3 flex items-start">
        <div className="relative z-10 w-[150px] pt-2">
          <p className="text-[23px] font-bold leading-[1.08] tracking-[-0.02em]">
            Your Trips
            <br />
            <span style={{ color: APP.blue }}>Live Here</span>
          </p>
          <p className="mt-2 text-[10px] font-medium leading-snug" style={{ color: APP.muted }}>
            Plan together. Split expenses. Share photos. Keep the memories.
          </p>
        </div>
        <Art k="suitcase" className="absolute -right-1 -top-1 w-[124px]" />
      </div>
      <div className="mt-3 flex gap-1.5">
        {[
          ["trips", "Create Trip", APP.blue],
          ["money", "Split Expenses", APP.green],
          ["photos", "Add Photos", "#7B5CF0"],
        ].map(([ic, t, c]) => (
          <span key={t} className="flex flex-1 items-center justify-center gap-1 rounded-[10px] bg-white py-[7px] text-[8.5px] font-bold" style={{ boxShadow: "0 4px 10px -8px rgba(28,51,95,0.4)" }}>
            <Icon n={ic} size={11} color={c} sw={2.2} />
            {t}
          </span>
        ))}
      </div>
      <Card className="relative mt-3 overflow-hidden px-3.5 py-3">
        <p className="text-[13.5px] font-bold">Plan Your Next Trip</p>
        <p className="mt-0.5 w-[130px] text-[9px] font-medium leading-snug" style={{ color: APP.muted }}>
          Bring your next adventure to life with your group.
        </p>
        <span className="mt-2.5 inline-flex items-center gap-1 rounded-[9px] px-2.5 py-[6px] text-[10px] font-bold text-white" style={{ background: APP.blue }}>
          <Icon n="plus" size={11} color="#fff" sw={2.6} /> Create Trip
        </span>
        <Art k="plan" className="absolute bottom-2 right-2 w-[104px]" />
      </Card>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-[13px] font-bold">Balances</span>
        <span className="flex items-center text-[10px] font-bold" style={{ color: APP.blue }}>
          See All <Icon n="chev" size={11} sw={2.4} />
        </span>
      </div>
      <div className="mt-1.5 flex gap-2">
        {(["Priya", "Kavin"] as Friend[]).map((n) => (
          <Card key={n} className="flex flex-1 items-center gap-2 p-2.5">
            <Avatar name={n} size={26} ring={false} />
            <span className="leading-tight">
              <span className="block text-[11px] font-bold">{n}</span>
              <span className="block text-[9px] font-semibold" style={{ color: APP.green }}>
                Owes you
              </span>
              <span className="block text-[11px] font-bold" style={{ color: APP.green }}>
                $30.00
              </span>
            </span>
          </Card>
        ))}
      </div>
    </Screen>
  );
}

function TripsModule({ style, className }: { style: CSSProperties; className?: string }) {
  return (
    <Module style={style} className={`p-3.5 ${className ?? ""}`}>
      <Head title="Trips" right={<Icon n="trips" size={17} color={APP.blue} sw={2.1} />} />
      <div className="mt-2.5">
        <Seg items={["Upcoming", "Past"]} active={0} />
      </div>
      <div className="mt-2.5 space-y-2">
        <ThumbRow img={PHOTO(3)} title="Coast Road Trip" meta="Fri, Jun 12" sub={MEMBERS} />
        <ThumbRow img={PHOTO(8)} title="Tokyo Trip" meta="Mon, Aug 3" sub="You, Priya, Kavin" />
      </div>
    </Module>
  );
}

function PhotosModule({ style, className }: { style: CSSProperties; className?: string }) {
  return (
    <Module style={style} className={`p-3.5 ${className ?? ""}`}>
      <Head title="Photos" right={<Icon n="grid" size={16} color={APP.navy} sw={2} />} />
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        {[1, 2, 3, 6, 7, 8].map((n) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={n} src={PHOTO(n)} alt="" className="h-[78px] w-full rounded-[10px] object-cover" />
        ))}
      </div>
    </Module>
  );
}

function BalanceModule({ style, className }: { style: CSSProperties; className?: string }) {
  return (
    <Module style={style} className={`p-3.5 ${className ?? ""}`}>
      <Head title="Expenses" right={<Icon n="money" size={17} color={APP.blue} sw={2.1} />} />
      <Card className="mt-2.5 flex items-center gap-3 px-3 py-2.5" style={{ background: APP.mint }}>
        <Art k="wallet" className="w-[52px]" />
        <span className="leading-tight">
          <span className="block text-[9.5px] font-medium" style={{ color: APP.muted }}>
            Overall Balance
          </span>
          <span className="block text-[12px] font-bold">You are owed</span>
          <span className="block text-[18px] font-bold" style={{ color: APP.green }}>
            $90.00
          </span>
        </span>
      </Card>
    </Module>
  );
}

function ChatModule({ style, className }: { style: CSSProperties; className?: string }) {
  return (
    <Module style={style} className={`p-3.5 ${className ?? ""}`}>
      <Head title="Chat" right={<Icon n="chat" size={17} color={APP.blue} sw={2.1} />} />
      <div className="mt-2.5">
        <Seg items={["All", "Trips", "Groups"]} active={0} icons={["", "trips", "users"]} />
      </div>
      <div className="mt-2.5 space-y-2">
        <ThumbRow img={PHOTO(3)} title="Coast Road Trip" right="06:41 PM" sub="Nila: All the photos are in our album!" />
        <ThumbRow img={PHOTO(8)} title="Tokyo Trip" right="Yesterday" sub="Priya: I've updated our itinerary." />
        <ThumbRow img={PHOTO(6)} title="Weekend Getaway" right="Mon" sub="You: Sounds perfect." />
      </div>
    </Module>
  );
}

export function MeetComposition() {
  return (
    <div className="absolute inset-0">
      <HomeScreen style={MEET_LAYOUT.home} className="meet-home" />
      <TripsModule style={MEET_LAYOUT.trips} className="meet-card" />
      <PhotosModule style={MEET_LAYOUT.photos} className="meet-card" />
      <BalanceModule style={MEET_LAYOUT.expenses} className="meet-card" />
      <ChatModule style={MEET_LAYOUT.chat} className="meet-card" />
      <p className="meet-caption absolute left-[290px] top-[540px] w-[420px] text-center text-[15px] font-semibold text-white">
        Trips · Expenses · Photos · Chat — one app
      </p>
    </div>
  );
}

/* ======================= Board 02 — Trip Planner ======================= */

function ItinItem({ time, icon, tint, title, sub }: { time: string; icon: string; tint: string; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-[34px] shrink-0 text-right text-[9.5px] font-bold" style={{ color: APP.muted }}>
        {time}
      </span>
      <Card className="flex flex-1 items-center gap-2.5 px-2.5 py-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px]" style={{ background: tint + "22", color: tint }}>
          <Icon n={icon} size={16} sw={2} />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[12px] font-bold">{title}</span>
          <span className="block truncate text-[9.5px] font-medium" style={{ color: APP.muted }}>
            {sub}
          </span>
        </span>
      </Card>
    </div>
  );
}

function PlannerComposition() {
  return (
    <div className="absolute inset-0">
      {/* Evidenced: Trips tab, Plan your next trip / Create Trip. */}
      <Screen style={box(48, 30, 262, 520)} tab="Trips">
        <TopBar title="Trips" />
        <div className="mt-3">
          <Seg items={["Upcoming", "Past"]} active={0} />
        </div>
        <Art k="tripMap" className="mx-auto mt-9 w-[196px]" />
        <p className="mt-5 text-center text-[17px] font-bold tracking-[-0.01em]">Plan your next trip ✈️</p>
        <p className="mx-auto mt-1.5 w-[200px] text-center text-[10px] font-medium leading-snug" style={{ color: APP.muted }}>
          Create a trip, invite your group, add plans, track expenses, and share memories — all in one place.
        </p>
        <span className="mx-auto mt-4 flex w-[150px] items-center justify-center gap-1 rounded-[11px] py-2 text-[12px] font-bold text-white" style={{ background: APP.blue }}>
          <Icon n="plus" size={13} color="#fff" sw={2.6} /> Create Trip
        </span>
      </Screen>

      {/* Itinerary — reconstructed (no itinerary screenshot supplied yet). */}
      <Screen style={box(330, 30, 300, 520)}>
        <DetailBar title="Coast Road Trip" sub={MEMBERS} thumb={PHOTO(3)} />
        <div className="mt-3 flex items-center gap-1 text-[9.5px] font-bold">
          {["Lisbon", "Porto", "Seville"].map((c, i) => (
            <span key={c} className="flex items-center gap-1">
              {i > 0 && <span style={{ color: APP.muted }}>→</span>}
              <span className="flex items-center gap-1 rounded-full bg-white px-2 py-1" style={{ boxShadow: "0 4px 10px -8px rgba(28,51,95,0.4)" }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: APP.red }} />
                {c}
              </span>
            </span>
          ))}
        </div>
        <div className="mt-3.5 space-y-2">
          <DateChip>Day 1 · Fri, Jun 12</DateChip>
          <ItinItem time="09:40" icon="plane" tint={APP.blue} title="Flight to Lisbon" sub="Arrives 11:55 · Terminal 1" />
          <ItinItem time="14:00" icon="bed" tint="#7B5CF0" title="Hotel check-in" sub="Old Town guesthouse · 2 nights" />
          <ItinItem time="18:30" icon="flag" tint="#E8833A" title="Sunset viewpoint" sub="Activity · 20 min walk" />
          <DateChip>Day 3 · Sun, Jun 14</DateChip>
          <ItinItem time="10:15" icon="car" tint={APP.green} title="Drive to Porto" sub="Transport · 3 h 10 min" />
        </div>
      </Screen>

      <Module style={box(650, 30, 302, 250)} className="p-4">
        <Head title="Add to itinerary" />
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            ["plane", "Flight", APP.blue],
            ["bed", "Hotel", "#7B5CF0"],
            ["car", "Transport", APP.green],
            ["flag", "Activity", "#E8833A"],
            ["users", "Meeting", "#D24B8C"],
            ["note", "Custom", APP.navy],
          ].map(([ic, t, c]) => (
            <Card key={t} className="flex flex-col items-center gap-1.5 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-[10px]" style={{ background: c + "1f", color: c }}>
                <Icon n={ic} size={18} sw={2} />
              </span>
              <span className="text-[10.5px] font-bold">{t}</span>
            </Card>
          ))}
        </div>
      </Module>

      <Module style={box(650, 300, 302, 250)} className="p-4">
        <Head title="Friends on this trip" />
        <div className="mt-3 space-y-1.5">
          {(["Priya", "Kavin", "Nila"] as Friend[]).map((n) => (
            <Card key={n} className="flex items-center gap-2.5 px-2.5 py-1.5">
              <Avatar name={n} size={26} ring={false} />
              <span className="flex-1 text-[12px] font-bold">{n}</span>
              <span className="flex items-center gap-1 rounded-full px-2 py-[3px] text-[9.5px] font-bold" style={{ background: APP.mint, color: APP.green }}>
                <Icon n="check" size={10} sw={2.8} /> Joined
              </span>
            </Card>
          ))}
        </div>
        <span className="mt-3 flex items-center justify-center gap-1.5 rounded-[11px] py-2 text-[11.5px] font-bold text-white" style={{ background: APP.blue }}>
          <Icon n="link" size={13} color="#fff" sw={2.3} /> Share invite link
        </span>
      </Module>
    </div>
  );
}

/* ======================= Board 03 — Trip Organization (no screenshots yet) ======================= */

function Task({ t, who, done }: { t: string; who: Friend; done?: boolean }) {
  return (
    <Card className="flex items-center gap-2.5 px-3 py-2.5">
      <span
        className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[6px]"
        style={done ? { background: APP.blue } : { boxShadow: `inset 0 0 0 1.8px ${APP.muted}80` }}
      >
        {done && <Icon n="check" size={12} color="#fff" sw={3} />}
      </span>
      <span className={`flex-1 text-[11.5px] font-semibold ${done ? "line-through opacity-50" : ""}`}>{t}</span>
      <Avatar name={who} size={22} ring={false} />
    </Card>
  );
}

function FileRow({ name, on }: { name: string; on: string }) {
  return (
    <Card className="flex items-center gap-2.5 px-3 py-2">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px]" style={{ background: "#E0483E1c", color: APP.red }}>
        <Icon n="file" size={16} sw={2} />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[11.5px] font-bold">{name}</span>
        <span className="block truncate text-[9.5px] font-medium" style={{ color: APP.muted }}>
          {on}
        </span>
      </span>
    </Card>
  );
}

function OrganizeComposition() {
  return (
    <div className="absolute inset-0">
      <Screen style={box(48, 30, 288, 520)}>
        <DetailBar title="Coast Road Trip" sub="Tasks" thumb={PHOTO(3)} />
        <div className="mt-3">
          <Seg items={["My tasks", "Everyone's"]} active={1} />
        </div>
        <div className="mt-3 space-y-2">
          <Task t="Book the guesthouse" who="You" done />
          <Task t="Pack chargers & adapters" who="You" />
          <Task t="Print the train tickets" who="Kavin" />
          <Task t="Share the packing list" who="Priya" />
          <Task t="Buy travel insurance" who="Nila" />
          <Task t="Reserve dinner for Friday" who="Priya" done />
        </div>
      </Screen>

      <Module style={box(356, 30, 288, 250)} className="p-4">
        <Head title="Trip notes" />
        <Card className="mt-3 px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-[12px] font-bold">
            <Icon n="note" size={14} color={APP.blue} sw={2.1} /> Arrival day
          </p>
          <p className="mt-1.5 text-[11px] font-medium leading-snug" style={{ color: APP.muted }}>
            Check-in after 2 pm. The station is a 10-minute walk — keep the booking code handy.
          </p>
          <p className="mt-2.5 flex items-center gap-1.5 rounded-[9px] px-2.5 py-1.5 text-[10.5px] font-bold" style={{ background: APP.chip, color: APP.blue }}>
            <Icon n="link" size={12} sw={2.3} /> Guesthouse location
          </p>
        </Card>
        <Card className="mt-2 flex items-center gap-2 px-3.5 py-2.5">
          <Icon n="note" size={14} color={APP.blue} sw={2.1} />
          <span className="text-[11px] font-semibold">Day 2 · Meet at the fountain, 10:00</span>
        </Card>
      </Module>

      <Module style={box(356, 300, 288, 250)} className="p-4">
        <Head title="Files" />
        <div className="mt-3 space-y-2">
          <FileRow name="Train tickets.pdf" on="Attached to Day 3 · Drive to Porto" />
          <FileRow name="Guesthouse booking.pdf" on="Attached to Day 1 · Hotel check-in" />
          <FileRow name="Packing list.pdf" on="Attached to a task · Priya" />
        </div>
      </Module>

      <Screen style={box(664, 30, 288, 520)}>
        <span className="flex w-max items-center gap-1.5 rounded-full px-2.5 py-1 text-[9.5px] font-bold text-white" style={{ background: APP.navy }}>
          <Icon n="offline" size={11} color="#fff" sw={2.2} /> Offline · saved itinerary
        </span>
        <div className="mt-3">
          <DetailBar title="Coast Road Trip" sub="Saved for offline viewing" thumb={PHOTO(3)} />
        </div>
        <div className="mt-3 space-y-2">
          <DateChip>Day 1 · Fri, Jun 12</DateChip>
          <ItinItem time="09:40" icon="plane" tint={APP.blue} title="Flight to Lisbon" sub="Arrives 11:55" />
          <ItinItem time="14:00" icon="bed" tint="#7B5CF0" title="Hotel check-in" sub="Old Town guesthouse" />
          <DateChip>Day 2 · Sat, Jun 13</DateChip>
          <ItinItem time="10:00" icon="flag" tint="#E8833A" title="Old town walk" sub="Activity · 2 h" />
          <ItinItem time="20:00" icon="food" tint={APP.red} title="Dinner together" sub="Booked for 4" />
        </div>
      </Screen>
    </div>
  );
}

/* ======================= Board 04 — Split Expenses ======================= */

function SplitComposition() {
  return (
    <div className="absolute inset-0">
      {/* Trip expenses (pattern from the supplied trip expense screens). */}
      <Screen style={box(48, 30, 286, 520)}>
        <DetailBar title="Coast Road Trip" sub={MEMBERS} thumb={PHOTO(3)} />
        <div className="mt-3 flex gap-2">
          {[
            ["My Expenses", "$55.00", "#E0483E"],
            ["Total Expenses", "$220.00", APP.blue],
          ].map(([l, v, c]) => (
            <Card key={l} className="flex flex-1 items-center gap-2 p-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full" style={{ background: c + "1c", color: c }}>
                <Icon n="money" size={16} sw={2} />
              </span>
              <span className="leading-tight">
                <span className="block text-[9px] font-medium" style={{ color: APP.muted }}>
                  {l}
                </span>
                <span className="block text-[13px] font-bold">{v}</span>
              </span>
            </Card>
          ))}
        </div>
        <Label style={{ marginTop: 14, marginBottom: 6, fontSize: 12.5 }}>Fri, Jun 12</Label>
        <ExpenseRow icon="food" tint="#E8833A" title="Dinner" paidBy="Paid by You" split="Split with 4 people" amount="$120.00" />
        <Label style={{ marginTop: 14, marginBottom: 6, fontSize: 12.5 }}>Thu, Jun 11</Label>
        <div className="space-y-2">
          <Card className="flex items-center gap-2.5 px-3 py-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]" style={{ background: APP.mint, color: APP.green }}>
              <Icon n="receipt" size={17} sw={2} />
            </span>
            <span className="flex-1 text-[12px] font-bold leading-tight">You paid Kavin</span>
            <span className="text-[12.5px] font-bold">$25.00</span>
          </Card>
          <ExpenseRow icon="car" tint={APP.green} title="Fuel" paidBy="Paid by Kavin" split="Split with 4 people" amount="$100.00" />
        </div>
        <Fabs />
      </Screen>

      {/* Expenses › Friends with overall balance (pattern from the supplied balance screens). */}
      <Screen style={box(354, 30, 286, 520)} tab="Expenses">
        <TopBar title="Expenses" />
        <div className="mt-3">
          <Seg items={["Friends", "Trips", "Groups"]} active={0} icons={["user", "trips", "users"]} />
        </div>
        <Card className="mt-3 flex items-center gap-3 px-3.5 py-3" style={{ background: APP.mint }}>
          <Art k="wallet" className="w-[58px]" />
          <span className="leading-tight">
            <span className="block text-[10px] font-medium" style={{ color: APP.muted }}>
              Overall Balance
            </span>
            <span className="block text-[13px] font-bold">You are owed</span>
            <span className="block text-[19px] font-bold" style={{ color: APP.green }}>
              $90.00
            </span>
          </span>
        </Card>
        <div className="mt-3 space-y-2">
          <BalanceRow name="Priya" owes="you" amount="$30.00" />
          <BalanceRow name="Kavin" owes="you" amount="$30.00" />
          <BalanceRow name="Nila" owes="you" amount="$30.00" />
        </div>
      </Screen>

      {/* One bill, four shares — story motion graphic. */}
      <Module style={box(660, 30, 292, 316)} className="p-4">
        <Head title="Dinner · $120.00" />
        <p className="mt-0.5 text-[10.5px] font-medium" style={{ color: APP.muted }}>
          Paid by Arun · split equally
        </p>
        <div className="mt-2.5">
          <Seg items={["Equally", "Custom"]} active={0} />
        </div>
        <div className="mt-2.5 space-y-1.5">
          {(["Arun", "Priya", "Kavin", "Nila"] as Friend[]).map((n) => (
            <Card key={n} className="flex items-center gap-2.5 px-2.5 py-[7px]">
              <Avatar name={n} size={24} ring={false} />
              <span className="flex-1 text-[11.5px] font-bold">{n}</span>
              <span className="text-[11.5px] font-bold">$30.00</span>
            </Card>
          ))}
        </div>
      </Module>

      <Module style={box(660, 362, 292, 188)} className="p-4">
        <Head title="Settle up" />
        <Card className="mt-2.5 flex items-center gap-2.5 px-3 py-2.5">
          <AvatarStack names={["Priya", "Arun"]} size={26} />
          <span className="flex-1 text-[11.5px] font-bold leading-tight">Priya → Arun</span>
          <span className="text-[12.5px] font-bold" style={{ color: APP.green }}>
            $30.00
          </span>
        </Card>
        <span className="mt-2.5 flex items-center justify-center gap-1.5 rounded-[11px] py-2 text-[11.5px] font-bold text-white" style={{ background: APP.blue }}>
          <Icon n="check" size={12} color="#fff" sw={2.8} /> Record settlement
        </span>
        <p className="mt-1.5 text-center text-[9.5px] font-medium leading-snug" style={{ color: APP.muted }}>
          Paid outside the app · Tripsil keeps the record
        </p>
      </Module>
    </div>
  );
}

/* ======================= Board 05 — Photo Sharing ======================= */

function PhotosComposition() {
  return (
    <div className="absolute inset-0">
      {/* Album (pattern from the supplied Photos screen: header, view toggle, 3-column grid). */}
      <Screen style={box(48, 30, 296, 520)} tab="Photos">
        <DetailBar title="Coast Road Trip" sub={MEMBERS} thumb={PHOTO(1)} />
        <div className="mt-3 flex justify-end gap-1.5">
          <span className="grid h-7 w-7 place-items-center rounded-[8px]" style={{ background: APP.navy }}>
            <Icon n="grid" size={14} color="#fff" sw={2} />
          </span>
          <span className="grid h-7 w-7 place-items-center rounded-[8px] bg-white">
            <Icon n="users" size={14} sw={2} />
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {[1, 2, 3, 4, 6, 7, 8, 5, 3].map((n, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={PHOTO(n)} alt="" className="h-[96px] w-full rounded-[10px] object-cover" />
          ))}
        </div>
        <Fabs />
      </Screen>

      {/* Photo viewer (photo kept near its source resolution: no blurry upscaling). */}
      <Module style={box(364, 30, 292, 330)} className="flex flex-col p-4">
        <div className="flex items-center gap-2">
          <Avatar name="Nila" size={26} ring={false} />
          <span className="leading-tight">
            <span className="block text-[12px] font-bold">Nila</span>
            <span className="block text-[9.5px] font-medium" style={{ color: APP.muted }}>
              Fri, Jun 12 · Coast Road Trip
            </span>
          </span>
        </div>
        <div className="mt-3 flex flex-1 items-center justify-center rounded-[14px] bg-[#16233d] p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PHOTO(1)} alt="" className="h-[226px] w-[189px] rounded-[8px] object-cover" />
        </div>
      </Module>

      {/* Choose who sees it. */}
      <Module style={box(676, 30, 276, 330)} className="p-4">
        <Head title="Share album" />
        <p className="mt-0.5 text-[10.5px] font-medium" style={{ color: APP.muted }}>
          Choose who can see it
        </p>
        <div className="mt-3 space-y-1.5">
          {(
            [
              ["Priya", true],
              ["Kavin", true],
              ["Nila", true],
              ["Arun", false],
            ] as [Friend, boolean][]
          ).map(([n, on]) => (
            <Card key={n} className="flex items-center gap-2.5 px-2.5 py-[7px]">
              <Avatar name={n} size={24} ring={false} />
              <span className="flex-1 text-[11.5px] font-bold">{n === "Arun" ? "You" : n}</span>
              <span
                className="grid h-[18px] w-[18px] place-items-center rounded-full"
                style={on ? { background: APP.blue } : { boxShadow: `inset 0 0 0 1.8px ${APP.muted}80` }}
              >
                {on && <Icon n="check" size={11} color="#fff" sw={3} />}
              </span>
            </Card>
          ))}
        </div>
        <span className="mt-3 flex items-center justify-center rounded-[11px] py-2 text-[11.5px] font-bold text-white" style={{ background: APP.blue }}>
          Share with 3 people
        </span>
      </Module>

      {/* Trip-linked and standalone albums. */}
      <Module style={box(364, 380, 588, 170)} className="p-4">
        <Head title="Albums" />
        <div className="mt-2.5 grid grid-cols-2 gap-3">
          {[
            { t: "Coast Road Trip", s: "Trip album · 4 people", p: [1, 3, 8] },
            { t: "Nila's Birthday", s: "Birthday album · 4 friends", p: [6, 2, 7] },
          ].map((a) => (
            <Card key={a.t} className="flex items-center gap-3 p-2.5">
              <span className="grid h-[72px] w-[100px] shrink-0 grid-cols-2 grid-rows-2 gap-[3px] overflow-hidden rounded-[10px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTO(a.p[0])} alt="" className="row-span-2 h-full w-full object-cover" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTO(a.p[1])} alt="" className="h-full w-full object-cover" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={PHOTO(a.p[2])} alt="" className="h-full w-full object-cover" />
              </span>
              <span className="leading-tight">
                <span className="block text-[12.5px] font-bold">{a.t}</span>
                <span className="mt-0.5 block text-[10px] font-medium" style={{ color: APP.muted }}>
                  {a.s}
                </span>
              </span>
            </Card>
          ))}
        </div>
      </Module>
    </div>
  );
}

/* ======================= Board 06 — Direct & Group Chat ======================= */

function InputBar() {
  return (
    <div className="absolute inset-x-[14px] bottom-[14px] flex items-center gap-2">
      <span className="h-[34px] flex-1 rounded-full bg-white" style={{ boxShadow: "0 4px 10px -8px rgba(28,51,95,0.4)" }} />
      <span className="grid h-[34px] w-[34px] place-items-center rounded-full" style={{ background: APP.blue }}>
        <Icon n="send" size={15} color="#fff" sw={2.2} />
      </span>
    </div>
  );
}

function ChatComposition() {
  return (
    <div className="absolute inset-0">
      <Screen style={box(48, 30, 280, 520)} tab="Chat">
        <TopBar title="Chat" />
        <div className="mt-3">
          <Seg items={["All", "Trips", "Groups"]} active={0} icons={["", "trips", "users"]} />
        </div>
        <div className="mt-3 space-y-2">
          <ThumbRow img={PHOTO(3)} title="Coast Road Trip" right="06:41 PM" sub="Nila: All the photos are in our album!" />
          <ThumbRow img={PHOTO(8)} title="Tokyo Trip" right="06/08" sub="Priya: I've updated our itinerary." />
          <ThumbRow img={PHOTO(6)} title="Flat 4B" right="06/05" sub="Kavin: Added this month's rent." />
          <ThumbRow img={PHOTO(2)} title="Weekend Getaway" right="05/30" sub="You: Sounds perfect." />
          <ThumbRow img={PHOTO(7)} title="Nila's Birthday" right="05/21" sub="Priya: Album's ready!" />
        </div>
      </Screen>

      <Screen style={box(348, 30, 316, 520)}>
        <DetailBar title="Coast Road Trip" sub={MEMBERS} thumb={PHOTO(3)} />
        <div className="mt-3 space-y-2">
          <DateChip>Fri, Jun 12</DateChip>
          <SystemNote>You added Nila</SystemNote>
          <Bubble text="What's the plan for tomorrow?" time="06:12 PM" />
          <Bubble from="Priya" text="I've updated our itinerary." time="06:14 PM" />
          <Bubble from="Kavin" text="I've added today's dinner expense." time="06:20 PM" />
          <Bubble from="Nila" text="All the photos are in our album!" time="06:41 PM" />
        </div>
        <InputBar />
      </Screen>

      <Screen style={box(684, 30, 268, 520)}>
        <DetailBar title="Priya" sub="Direct message" avatar="Priya" />
        <div className="mt-3 space-y-2">
          <DateChip>Sat, Jun 13</DateChip>
          <Bubble from="Priya" text="Can you send me the train times?" time="09:02 AM" />
          <Bubble text="Done — they're in the trip notes." time="09:04 AM" />
          <Bubble from="Priya" text="Perfect, thanks!" time="09:05 AM" />
          <Bubble text="See you at the station at 10." time="09:06 AM" />
        </div>
        <InputBar />
      </Screen>
    </div>
  );
}

/* ======================= Board 07 — Beyond the Trip ======================= */

function GroupRow({ icon, tint, title, sub, status, color }: { icon: string; tint: string; title: string; sub: string; status: string; color: string }) {
  return (
    <Card className="flex items-center gap-2.5 p-2.5">
      <span className="grid h-[44px] w-[44px] shrink-0 place-items-center rounded-[11px]" style={{ background: tint + "1f", color: tint }}>
        <Icon n={icon} size={21} sw={2} />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[12.5px] font-bold">{title}</span>
        <span className="block truncate text-[9.5px] font-medium" style={{ color: APP.muted }}>
          {sub}
        </span>
        <span className="mt-0.5 block text-[10px] font-bold" style={{ color }}>
          {status}
        </span>
      </span>
      <Icon n="chev" size={13} color={APP.muted} />
    </Card>
  );
}

function EverydayComposition() {
  return (
    <div className="absolute inset-0">
      <Screen style={box(48, 30, 284, 520)} tab="Expenses">
        <TopBar title="Expenses" />
        <div className="mt-3">
          <Seg items={["Friends", "Trips", "Groups"]} active={2} icons={["user", "trips", "users"]} />
        </div>
        <div className="mt-3 space-y-2">
          <GroupRow icon="home2" tint={APP.blue} title="Flat 4B" sub="Rent · groceries · bills" status="You owe $247.00" color={APP.red} />
          <GroupRow icon="coffee" tint="#B0703A" title="Coffee Club" sub="Weekday coffees" status="Owes you $12.00" color={APP.green} />
          <GroupRow icon="food" tint="#E8833A" title="Office Lunch" sub="Colleagues" status="All settled up" color={APP.muted} />
          <GroupRow icon="cake" tint="#D24B8C" title="Nila's Birthday" sub="Gift and dinner" status="Owes you $18.00" color={APP.green} />
        </div>
      </Screen>

      <Screen style={box(352, 30, 284, 520)}>
        <DetailBar title="Flat 4B" sub={MEMBERS} thumb={PHOTO(6)} />
        <Label style={{ marginTop: 14, marginBottom: 6, fontSize: 12.5 }}>Wed, Jul 1</Label>
        <div className="space-y-2">
          <ExpenseRow icon="home2" tint={APP.blue} title="Rent · July" paidBy="Paid by Priya" split="Split with 4 people" amount="$1,200.00" />
          <ExpenseRow icon="cart" tint={APP.green} title="Groceries" paidBy="Paid by You" split="Split with 4 people" amount="$84.00" />
        </div>
        <Label style={{ marginTop: 14, marginBottom: 6, fontSize: 12.5 }}>Mon, Jun 29</Label>
        <div className="space-y-2">
          <ExpenseRow icon="link" tint="#7B5CF0" title="Internet" paidBy="Paid by Kavin" split="Split with 4 people" amount="$40.00" />
          <ExpenseRow icon="coffee" tint="#B0703A" title="Coffee" paidBy="Paid by Nila" split="Split with 2 people" amount="$9.00" />
        </div>
        <Fabs />
      </Screen>

      <Module style={box(656, 30, 296, 236)} className="p-4">
        <Head title="Nila's Birthday" />
        <p className="mt-0.5 text-[10.5px] font-medium" style={{ color: APP.muted }}>
          Birthday memories · shared album
        </p>
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {[6, 7, 2, 1, 8, 4].map((n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={n} src={PHOTO(n)} alt="" className="h-[66px] w-full rounded-[9px] object-cover" />
          ))}
        </div>
      </Module>

      <Module style={box(656, 282, 296, 190)} className="p-4">
        <Head title="Flat 4B" right={<Icon n="chat" size={16} color={APP.blue} sw={2.1} />} />
        <div className="mt-2.5 space-y-2">
          <Bubble from="Kavin" text="Internet bill's in. Movie night Friday?" time="08:15 PM" />
          <Bubble text="I'm in — I'll bring snacks." time="08:17 PM" />
        </div>
      </Module>

      <p className="absolute left-[656px] top-[494px] text-[34px] font-bold leading-none tracking-[-0.02em] text-white">Everyday expenses, made easy.</p>
    </div>
  );
}

/** Completed board composition per widget. */
export function Composition({ widget }: { widget: WidgetKind }) {
  switch (widget) {
    case "meet":
      return <MeetComposition />;
    case "planner":
      return <PlannerComposition />;
    case "organize":
      return <OrganizeComposition />;
    case "split":
      return <SplitComposition />;
    case "photos":
      return <PhotosComposition />;
    case "chat":
      return <ChatComposition />;
    case "everyday":
      return <EverydayComposition />;
  }
}

/* ======================= Inactive previews (neutral board state) ======================= */

/**
 * The 300 × 440 tile on the neutral board. Rendered here (dev gallery) and captured once to
 * /tripsil-ui/previews/<widget>.webp by tools/ui-crops/capture-previews.mjs, so the in-world face
 * texture (boardFace.ts) and the DOM card show the identical image before activation.
 */
export const PREVIEW_SRC = (w: WidgetKind) => `/tripsil-ui/previews/${w}.webp`;

export function PreviewTile({ widget }: { widget: WidgetKind }) {
  const tile = "relative flex h-[440px] w-[300px] flex-col overflow-hidden rounded-[26px] px-6 py-7 text-left";
  const s: CSSProperties = { background: APP.bg, color: APP.navy };
  switch (widget) {
    case "meet":
      return (
        <div className={tile} style={s}>
          <p className="text-[30px] font-bold leading-[1.05] tracking-[-0.02em]">
            Your Trips
            <br />
            <span style={{ color: APP.blue }}>Live Here</span>
          </p>
          <Art k="suitcase" className="mx-auto mt-5 w-[200px]" />
          <div className="mt-auto grid grid-cols-4 gap-2">
            {[
              ["trips", APP.blue],
              ["money", APP.green],
              ["photos", "#7B5CF0"],
              ["chat", "#E8833A"],
            ].map(([ic, c]) => (
              <span key={ic} className="grid h-[52px] place-items-center rounded-[14px] bg-white" style={{ boxShadow: "0 6px 14px -10px rgba(28,51,95,0.45)" }}>
                <Icon n={ic} size={24} color={c} sw={2.1} />
              </span>
            ))}
          </div>
        </div>
      );
    case "planner":
      return (
        <div className={tile} style={s}>
          <Art k="tripMap" className="mx-auto mt-6 w-[236px]" />
          <p className="mt-7 text-center text-[22px] font-bold tracking-[-0.01em]">Plan your next trip</p>
          <span className="mx-auto mt-auto flex w-[190px] items-center justify-center gap-1.5 rounded-[14px] py-3 text-[16px] font-bold text-white" style={{ background: APP.blue }}>
            <Icon n="plus" size={17} color="#fff" sw={2.6} /> Create Trip
          </span>
        </div>
      );
    case "organize":
      return (
        <div className={tile} style={s}>
          <Art k="plan" className="mx-auto mt-3 w-[210px]" />
          <div className="mt-auto space-y-2.5">
            {[
              ["Book the guesthouse", true],
              ["Print the train tickets", false],
              ["Share the packing list", false],
            ].map(([t, d]) => (
              <Card key={t as string} className="flex items-center gap-3 px-3.5 py-3">
                <span className="grid h-[22px] w-[22px] place-items-center rounded-[7px]" style={d ? { background: APP.blue } : { boxShadow: `inset 0 0 0 2px ${APP.muted}80` }}>
                  {d && <Icon n="check" size={14} color="#fff" sw={3} />}
                </span>
                <span className="text-[15px] font-semibold">{t}</span>
              </Card>
            ))}
          </div>
        </div>
      );
    case "split":
      return (
        <div className={tile} style={s}>
          <Card className="flex flex-col items-center px-4 py-5" style={{ background: APP.mint }}>
            <Art k="wallet" className="w-[104px]" />
            <span className="mt-2 text-[13px] font-medium" style={{ color: APP.muted }}>
              Overall Balance
            </span>
            <span className="text-[17px] font-bold">You are owed</span>
            <span className="text-[34px] font-bold leading-tight" style={{ color: APP.green }}>
              $90.00
            </span>
          </Card>
          <div className="mt-auto space-y-2.5">
            {(["Priya", "Kavin"] as Friend[]).map((n) => (
              <Card key={n} className="flex items-center gap-3 px-3.5 py-3">
                <Avatar name={n} size={34} ring={false} />
                <span className="flex-1 text-[15px] font-bold">{n}</span>
                <span className="text-[15px] font-bold" style={{ color: APP.green }}>
                  $30.00
                </span>
              </Card>
            ))}
          </div>
        </div>
      );
    case "photos":
      return (
        <div className={`${tile} !px-4 !py-4`} style={s}>
          <div className="grid h-full grid-cols-2 grid-rows-3 gap-2">
            {[1, 3, 8, 2, 6, 7].map((n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={n} src={PHOTO(n)} alt="" className="h-full w-full rounded-[14px] object-cover" />
            ))}
          </div>
        </div>
      );
    case "chat":
      return (
        <div className={`${tile} justify-center gap-3`} style={s}>
          <BigBubble text="What's the plan for tomorrow?" />
          <BigBubble from="Priya" text="I've updated our itinerary." />
          <BigBubble from="Nila" text="All the photos are in our album!" />
        </div>
      );
    case "everyday":
      return (
        <div className={tile} style={s}>
          <div className="space-y-2.5">
            {[
              ["home2", APP.blue, "Rent · July", "$1,200.00"],
              ["cart", APP.green, "Groceries", "$84.00"],
              ["coffee", "#B0703A", "Coffee", "$9.00"],
            ].map(([ic, c, t, v]) => (
              <Card key={t} className="flex items-center gap-3 px-3.5 py-3">
                <span className="grid h-10 w-10 place-items-center rounded-[11px]" style={{ background: c + "1f", color: c }}>
                  <Icon n={ic} size={20} sw={2} />
                </span>
                <span className="flex-1 text-[15px] font-bold">{t}</span>
                <span className="text-[14px] font-bold" style={{ color: APP.blue }}>
                  {v}
                </span>
              </Card>
            ))}
          </div>
          <p className="mt-auto text-[26px] font-bold leading-[1.1] tracking-[-0.02em]">
            Everyday expenses,
            <br />
            <span style={{ color: APP.blue }}>made easy.</span>
          </p>
        </div>
      );
  }
}

function BigBubble({ from, text }: { from?: Friend; text: string }) {
  if (!from)
    return (
      <div className="ml-auto max-w-[86%] rounded-[18px] rounded-br-[6px] px-4 py-2.5 text-[16px] font-semibold leading-snug text-white" style={{ background: APP.blue }}>
        {text}
      </div>
    );
  return (
    <div className="flex items-end gap-2">
      <Avatar name={from} size={30} ring={false} />
      <div className="max-w-[82%] rounded-[18px] rounded-bl-[6px] bg-white px-4 py-2.5" style={{ boxShadow: "0 6px 14px -10px rgba(28,51,95,0.45)" }}>
        <p className="text-[11px] font-bold" style={{ color: from === "Priya" ? "#3E8EE0" : "#8A6BE8" }}>
          {from}
        </p>
        <p className="text-[16px] font-semibold leading-snug">{text}</p>
      </div>
    </div>
  );
}

/* ======================= Compact compositions (Stage 8: phones, tablets, short landscape) ======================= */

/**
 * On portrait, tablet and short-landscape viewports the full 1000 × 600 composition would render the
 * app text at 4–7 px. Instead each board shows one or two complete product modules (the same
 * recreated Tripsil UI), scaled by `k` so text lands near its true size on screen. Module order =
 * priority: the first is always shown, the second when the board is wide enough (tablets).
 * Every module is a complete card that fits its 340 × 210 box — nothing is cropped.
 */
export const COMPACT_MODULE = { w: 340, h: 210, gap: 18 } as const;

function CM({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <Module style={{ width: COMPACT_MODULE.w, height: COMPACT_MODULE.h }} className={`cm-item shrink-0 p-3.5 ${className}`}>
      {children}
    </Module>
  );
}

function OwedCard() {
  return (
    <Card className="mt-2 flex items-center gap-3 px-3 py-2" style={{ background: APP.mint }}>
      <Art k="wallet" className="w-[44px]" />
      <span className="leading-tight">
        <span className="block text-[9.5px] font-medium" style={{ color: APP.muted }}>
          Overall Balance
        </span>
        <span className="block text-[11.5px] font-bold">You are owed</span>
        <span className="block text-[17px] font-bold" style={{ color: APP.green }}>
          $90.00
        </span>
      </span>
    </Card>
  );
}

function PersonRow({ n, right, check }: { n: Friend; right?: string; check?: boolean }) {
  return (
    <Card className="flex items-center gap-2.5 px-2.5 py-1">
      <Avatar name={n} size={20} ring={false} />
      <span className="flex-1 text-[11px] font-bold">{n}</span>
      {right && <span className="text-[11px] font-bold">{right}</span>}
      {check && (
        <span className="grid h-[16px] w-[16px] place-items-center rounded-full" style={{ background: APP.blue }}>
          <Icon n="check" size={10} color="#fff" sw={3} />
        </span>
      )}
    </Card>
  );
}

const ITEM_TYPES: [string, string, string][] = [
  ["plane", "Flight", APP.blue],
  ["bed", "Hotel", "#7B5CF0"],
  ["car", "Transport", APP.green],
  ["flag", "Activity", "#E8833A"],
  ["users", "Meeting", "#D24B8C"],
  ["note", "Custom", APP.navy],
];

const CAPABILITIES: [string, string, string][] = [
  ["trips", "Trips", APP.blue],
  ["money", "Expenses", APP.green],
  ["photos", "Photos", "#7B5CF0"],
  ["chat", "Chat", "#E8833A"],
];

function CompactModules({ widget }: { widget: WidgetKind }): ReactNode[] {
  switch (widget) {
    case "meet":
      return [
        <CM key="a">
          <div className="relative flex">
            <div className="relative z-10 w-[170px] pt-1">
              <p className="text-[21px] font-bold leading-[1.08] tracking-[-0.02em]">
                Your Trips
                <br />
                <span style={{ color: APP.blue }}>Live Here</span>
              </p>
              <p className="mt-1.5 text-[10px] font-medium leading-snug" style={{ color: APP.muted }}>
                Plan together. Split expenses. Share photos. Keep the memories.
              </p>
            </div>
            <Art k="suitcase" className="absolute -right-1 -top-2 w-[118px]" />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {CAPABILITIES.map(([ic, t, c]) => (
              <Card key={t} className="flex flex-col items-center gap-1 py-2">
                <Icon n={ic} size={17} color={c} sw={2.1} />
                <span className="text-[9.5px] font-bold">{t}</span>
              </Card>
            ))}
          </div>
        </CM>,
        <CM key="b">
          <Head title="Balances" right={<Icon n="money" size={16} color={APP.blue} sw={2.1} />} />
          <OwedCard />
          <div className="mt-1.5 space-y-1.5">
            <BalanceRow name="Priya" owes="you" amount="$30.00" />
          </div>
        </CM>,
      ];
    case "planner":
      return [
        <CM key="a">
          <Head title="Coast Road Trip" right={<AvatarStack names={["You", "Priya", "Kavin", "Nila"]} size={20} />} />
          <div className="mt-2 flex items-center gap-1 text-[9.5px] font-bold">
            {["Lisbon", "Porto", "Seville"].map((c, i) => (
              <span key={c} className="flex items-center gap-1">
                {i > 0 && <span style={{ color: APP.muted }}>→</span>}
                <span className="flex items-center gap-1 rounded-full bg-white px-2 py-0.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: APP.red }} />
                  {c}
                </span>
              </span>
            ))}
          </div>
          <div className="mt-2.5 space-y-1.5">
            <ItinItem time="09:40" icon="plane" tint={APP.blue} title="Day 1 · Flight to Lisbon" sub="Arrives 11:55 · Terminal 1" />
            <ItinItem time="14:00" icon="bed" tint="#7B5CF0" title="Hotel check-in" sub="Old Town guesthouse · 2 nights" />
          </div>
        </CM>,
        <CM key="b">
          <Head title="Add to itinerary" />
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {ITEM_TYPES.map(([ic, t, c]) => (
              <Card key={t} className="flex flex-col items-center gap-1 py-2">
                <span className="grid h-8 w-8 place-items-center rounded-[9px]" style={{ background: c + "1f", color: c }}>
                  <Icon n={ic} size={16} sw={2} />
                </span>
                <span className="text-[10px] font-bold">{t}</span>
              </Card>
            ))}
          </div>
        </CM>,
      ];
    case "organize":
      return [
        <CM key="a">
          <Head title="Tasks" right={<span className="text-[10px] font-bold" style={{ color: APP.muted }}>Coast Road Trip</span>} />
          <div className="mt-2.5 space-y-1.5">
            <Task t="Book the guesthouse" who="You" done />
            <Task t="Print the train tickets" who="Kavin" />
            <Task t="Share the packing list" who="Priya" />
          </div>
        </CM>,
        <CM key="b">
          <span className="flex w-max items-center gap-1.5 rounded-full px-2.5 py-1 text-[9.5px] font-bold text-white" style={{ background: APP.navy }}>
            <Icon n="offline" size={11} color="#fff" sw={2.2} /> Offline · saved itinerary
          </span>
          <div className="mt-2 space-y-1.5">
            <DateChip>Day 1 · Fri, Jun 12</DateChip>
            <ItinItem time="09:40" icon="plane" tint={APP.blue} title="Flight to Lisbon" sub="Arrives 11:55" />
            <ItinItem time="14:00" icon="bed" tint="#7B5CF0" title="Hotel check-in" sub="Old Town guesthouse" />
          </div>
        </CM>,
      ];
    case "split":
      return [
        <CM key="a">
          <Head title="Expenses" right={<Icon n="money" size={16} color={APP.blue} sw={2.1} />} />
          <OwedCard />
          <div className="mt-1.5 space-y-1.5">
            <BalanceRow name="Priya" owes="you" amount="$30.00" />
          </div>
        </CM>,
        <CM key="b">
          <Head title="Dinner · $120.00" />
          <p className="text-[10px] font-medium" style={{ color: APP.muted }}>
            Paid by Arun · split equally
          </p>
          <div className="mt-2 space-y-1">
            {(["Arun", "Priya", "Kavin", "Nila"] as Friend[]).map((n) => (
              <PersonRow key={n} n={n} right="$30.00" />
            ))}
          </div>
        </CM>,
      ];
    case "photos":
      return [
        <CM key="a">
          <Head title="Coast Road Trip" right={<Icon n="grid" size={15} color={APP.navy} sw={2} />} />
          <p className="text-[10px] font-medium" style={{ color: APP.muted }}>
            {MEMBERS}
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {[1, 3, 8, 2, 6, 7].map((n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={n} src={PHOTO(n)} alt="" loading="lazy" decoding="async" width={100} height={64} className="h-[64px] w-full rounded-[9px] object-cover" />
            ))}
          </div>
        </CM>,
        <CM key="b">
          <Head title="Share album" />
          <p className="text-[10px] font-medium" style={{ color: APP.muted }}>
            Choose who can see it
          </p>
          <div className="mt-2 space-y-1">
            {(["Priya", "Kavin", "Nila"] as Friend[]).map((n) => (
              <PersonRow key={n} n={n} check />
            ))}
          </div>
          <span className="mt-2 flex items-center justify-center rounded-[10px] py-1.5 text-[11px] font-bold text-white" style={{ background: APP.blue }}>
            Share with 3 people
          </span>
        </CM>,
      ];
    case "chat":
      return [
        <CM key="a">
          <Head title="Coast Road Trip" right={<Icon n="chat" size={15} color={APP.blue} sw={2.1} />} />
          <div className="mt-2 space-y-1.5">
            <Bubble text="What's the plan for tomorrow?" time="06:12 PM" />
            <Bubble from="Priya" text="I've updated our itinerary." time="06:14 PM" />
          </div>
        </CM>,
        <CM key="b">
          <Head title="Chat" right={<span className="text-[10px] font-bold" style={{ color: APP.muted }}>All · Trips · Groups</span>} />
          <div className="mt-2.5 space-y-1.5">
            <ThumbRow img={PHOTO(3)} title="Coast Road Trip" right="06:41 PM" sub="Nila: All the photos are in our album!" />
            <ThumbRow img={PHOTO(6)} title="Flat 4B" right="06/05" sub="Kavin: Added this month's rent." />
          </div>
        </CM>,
      ];
    case "everyday":
      return [
        <CM key="a">
          <Head title="Flat 4B" right={<span className="text-[10px] font-bold" style={{ color: APP.muted }}>Household</span>} />
          <div className="mt-2 space-y-1.5">
            <ExpenseRow icon="home2" tint={APP.blue} title="Rent · July" paidBy="Paid by Priya" split="Split with 4 people" amount="$1,200.00" />
            <ExpenseRow icon="coffee" tint="#B0703A" title="Coffee" paidBy="Paid by Nila" split="Split with 2 people" amount="$9.00" />
          </div>
        </CM>,
        <CM key="b">
          <Head title="Groups" />
          <div className="mt-2 space-y-1.5">
            <GroupRow icon="coffee" tint="#B0703A" title="Coffee Club" sub="Weekday coffees" status="Owes you $12.00" color={APP.green} />
            <GroupRow icon="cake" tint="#D24B8C" title="Nila's Birthday" sub="Shared album · gift and dinner" status="Owes you $18.00" color={APP.green} />
          </div>
        </CM>,
      ];
  }
}

/** Compact board content: `count` modules side by side, scaled by `k`, centred on the 1000 × 600 board. */
export function CompactComposition({ widget, k, count }: { widget: WidgetKind; k: number; count: number }) {
  const mods = CompactModules({ widget }).slice(0, Math.max(1, count));
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="flex" style={{ gap: COMPACT_MODULE.gap, transform: `scale(${k})`, transformOrigin: "50% 50%" }}>
        {mods}
      </div>
    </div>
  );
}

/** Standalone responsive product visual (standard / native-scroll view): both modules, wrapping. */
export function FeatureVisual({ widget }: { widget: WidgetKind }) {
  return <div className="flex flex-wrap justify-center gap-4">{CompactModules({ widget })}</div>;
}
