"use client";

import type { CSSProperties, ReactNode } from "react";

/**
 * Recreated Tripsil app UI primitives for the feature boards.
 *
 * Rebuilt from the supplied app screenshots (layout, colours, components): blush canvas, white
 * rounded cards with soft shadows, navy segmented tabs, blue primary actions and sent bubbles, green
 * "owes you" / red "you owe" amounts, light-blue date chips and the five-tab bar. They render crisp at
 * any size instead of pasting low-resolution, partly cut-off WhatsApp screenshots. Content is demo data
 * (the four friends, USD). Which screens lack a source screenshot is recorded in boardContent.tsx.
 */

export const APP = {
  bg: "#FBF4F4",
  navy: "#1C335F",
  blue: "#0273FC",
  green: "#259D64",
  red: "#E0483E",
  mint: "#F3FBF7",
  chip: "#EAF3FE",
  muted: "#6B7A90",
} as const;

export const ART = {
  suitcase: { src: "/tripsil-ui/art/suitcase.webp", w: 272, h: 266 },
  plan: { src: "/tripsil-ui/art/plan.webp", w: 237, h: 193 },
  tripMap: { src: "/tripsil-ui/art/trip-map.webp", w: 393, h: 320 },
  wallet: { src: "/tripsil-ui/art/wallet.webp", w: 124, h: 113 },
} as const;

/** Gallery photos (cropped from the supplied Photos screenshot; publication clearance pending). */
export const PHOTO = (n: number) => `/tripsil-ui/photos/p${((n - 1) % 8) + 1}.webp`;

export const box = (x: number, y: number, w: number, h: number): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h });

/* ---------------- icons (stroke, 24-unit grid) ---------------- */

const P: Record<string, ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  trips: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M8 7v13M16 7v13" />
    </>
  ),
  money: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M14.8 9.2c-.5-.8-1.5-1.2-2.8-1.2-1.6 0-2.8.8-2.8 2s1.2 1.6 2.8 2 2.8.9 2.8 2.1-1.2 2-2.8 2c-1.4 0-2.4-.5-2.9-1.3M12 6.5v11" />
    </>
  ),
  chat: <path d="M4 18.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8z" />,
  photos: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m3 16 5-5 4 4 3-3 6 6" />
      <circle cx="15.5" cy="8.5" r="1.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  bell: <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" />,
  plus: <path d="M12 5v14M5 12h14" />,
  back: <path d="M19 12H5m6-6-6 6 6 6" />,
  chev: <path d="m9 6 6 6-6 6" />,
  dots: <path d="M12 5h.01M12 12h.01M12 19h.01" strokeWidth={3.2} />,
  cal: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.2-3.6 4.2-5.5 8-5.5s6.8 1.9 8 5.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 19.5c.9-3.2 3.4-5 6.5-5s5.6 1.8 6.5 5M16 4.8a3.4 3.4 0 0 1 0 6.4M17.5 14.6c2 .5 3.4 2.2 4 4.9" />
    </>
  ),
  send: <path d="m4 12 16-8-6 16-2.5-6.5z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  plane: <path d="M10.5 13.5 4 11l1.5-1.5 7 1 4-4.5a1.8 1.8 0 0 1 2.5 2.5l-4.5 4 1 7L14 21l-2.5-6.5L8 18v2l-1.5 1-1-3-3-1 1-1.5h2z" />,
  bed: <path d="M3 18V7m0 7h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 11.5h.01" strokeWidth={2.2} />,
  car: (
    <>
      <path d="M5 16.5V12l2-5h10l2 5v4.5M3.5 12h17" />
      <circle cx="7.5" cy="16.5" r="1.8" />
      <circle cx="16.5" cy="16.5" r="1.8" />
    </>
  ),
  flag: <path d="M5 21V4m0 1h11l-2 4 2 4H5" />,
  food: <path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M16 21V3c-2 1.5-3 4-3 7h3" />,
  file: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </>
  ),
  note: <path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8.5 9h7M8.5 12.5h4" />,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  offline: <path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 4.2-2.5M19 13a10 10 0 0 0-2-1.5M2 9.5a15 15 0 0 1 4.5-2.6M22 9.5A15 15 0 0 0 11 5.6M12 20h.01" />,
  home2: <path d="M4 11 12 4l8 7v9H4zM10 20v-5h4v5" />,
  coffee: <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M11 3v3" />,
  cart: <path d="M3 4h2.5l2.2 10.5h10.6L20.5 8H7M9 19.5h.01M17 19.5h.01" strokeWidth={2.2} />,
  cake: <path d="M4 20h16v-8H4zM4 15.5c2.6 1.6 5.4 1.6 8 0s5.4-1.6 8 0M12 12V8M12 5.5v.01" />,
  receipt: <path d="M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21zM9 8h6M9 12h6M9 16h3" />,
};

export function Icon({ n, size = 16, color = "currentColor", sw = 1.9, style }: { n: keyof typeof P | string; size?: number; color?: string; sw?: number; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flexShrink: 0, ...style }}>
      {P[n]}
    </svg>
  );
}

/* ---------------- people ---------------- */

export const FRIENDS = {
  Arun: "#FF9A6B",
  Priya: "#7DB8F5",
  Kavin: "#F6C453",
  Nila: "#B49CF6",
  You: "#93A5C0",
} as const;
export type Friend = keyof typeof FRIENDS;

export function Avatar({ name, size = 30, ring = true }: { name: Friend; size?: number; ring?: boolean }) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full font-bold text-white"
      style={{ width: size, height: size, background: FRIENDS[name], fontSize: size * 0.42, boxShadow: ring ? "0 0 0 2px #fff" : undefined }}
    >
      {name === "You" ? <Icon n="user" size={size * 0.55} color="#fff" sw={2.2} /> : name[0]}
    </span>
  );
}

export function AvatarStack({ names = ["Arun", "Priya", "Kavin", "Nila"] as Friend[], size = 28 }: { names?: Friend[]; size?: number }) {
  return (
    <span className="flex" style={{ marginLeft: size * 0.1 }}>
      {names.map((n, i) => (
        <span key={n} style={{ marginLeft: i ? -size * 0.3 : 0 }}>
          <Avatar name={n} size={size} />
        </span>
      ))}
    </span>
  );
}

/* ---------------- surfaces ---------------- */

/** One frameless app screen (no device shell): blush canvas, optional tab bar. */
export function Screen({ style, className = "", tab, children }: { style: CSSProperties; className?: string; tab?: TabKey; children: ReactNode }) {
  return (
    <div className={`overflow-hidden rounded-[26px] text-left ${className}`} style={{ background: APP.bg, color: APP.navy, boxShadow: "0 30px 60px -30px rgba(3,18,60,0.65), 0 0 0 1px rgba(255,255,255,0.6)", ...style }}>
      <div className="flex h-full flex-col">
        <div className="relative min-h-0 flex-1 px-[14px] pt-[14px]">{children}</div>
        {tab && <TabBar active={tab} />}
      </div>
    </div>
  );
}

export function Card({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`rounded-[16px] bg-white ${className}`} style={{ boxShadow: "0 6px 16px -10px rgba(28,51,95,0.35)", ...style }}>
      {children}
    </div>
  );
}

/** Floating module (a complete UI card shown at a larger, legible scale). */
export function Module({ style, className = "", children }: { style: CSSProperties; className?: string; children: ReactNode }) {
  return (
    <div className={`overflow-hidden rounded-[22px] text-left ${className}`} style={{ background: APP.bg, color: APP.navy, boxShadow: "0 26px 50px -28px rgba(3,18,60,0.7), 0 0 0 1px rgba(255,255,255,0.6)", ...style }}>
      {children}
    </div>
  );
}

type TabKey = "Home" | "Trips" | "Expenses" | "Chat" | "Photos";
const TABS: [TabKey, string][] = [
  ["Home", "home"],
  ["Trips", "trips"],
  ["Expenses", "money"],
  ["Chat", "chat"],
  ["Photos", "photos"],
];
export function TabBar({ active }: { active: TabKey }) {
  return (
    <div className="flex shrink-0 items-start justify-around bg-white px-1 pb-2.5 pt-2" style={{ boxShadow: "0 -6px 14px -12px rgba(28,51,95,0.4)" }}>
      {TABS.map(([k, ic]) => {
        const on = k === active;
        return (
          <span key={k} className="flex w-12 flex-col items-center gap-0.5" style={{ color: on ? APP.blue : "#7D8799" }}>
            <Icon n={ic} size={17} sw={on ? 2.2 : 1.7} />
            <span className="text-[8.5px] font-semibold">{k}</span>
            <span className="mt-0.5 h-[2px] w-5 rounded-full" style={{ background: on ? APP.blue : "transparent" }} />
          </span>
        );
      })}
    </div>
  );
}

/** Tab-root header: avatar · title · search / bell / blue plus. */
export function TopBar({ title, logo }: { title?: string; logo?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name="You" size={30} ring={false} />
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="Tripsil" className="h-[22px] w-auto" />
      ) : (
        <span className="text-[21px] font-bold tracking-[-0.02em]">{title}</span>
      )}
      <span className="ml-auto flex items-center gap-2.5" style={{ color: APP.navy }}>
        {!logo && <Icon n="search" size={18} sw={2.1} />}
        <Icon n="bell" size={18} sw={2} />
        <span className="grid h-[28px] w-[28px] place-items-center rounded-full" style={{ background: APP.blue }}>
          <Icon n="plus" size={16} color="#fff" sw={2.6} />
        </span>
      </span>
    </div>
  );
}

/** Detail header: back · thumbnail · title / members · menu. */
export function DetailBar({ title, sub, thumb, avatar }: { title: string; sub: string; thumb?: string; avatar?: Friend }) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon n="back" size={19} sw={2.1} />
      {avatar ? (
        <Avatar name={avatar} size={32} ring={false} />
      ) : (
        thumb && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" className="h-[32px] w-[32px] rounded-full object-cover" />
        )
      )}
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[14px] font-bold">{title}</span>
        <span className="block truncate text-[10.5px] font-medium" style={{ color: APP.muted }}>
          {sub}
        </span>
      </span>
      <Icon n="dots" size={18} style={{ marginLeft: "auto" }} />
    </div>
  );
}

/** Segmented control: white track, active = navy pill. */
export function Seg({ items, active, icons }: { items: string[]; active: number; icons?: string[] }) {
  return (
    <div className="flex rounded-full bg-white p-[3px]" style={{ boxShadow: "0 4px 12px -8px rgba(28,51,95,0.35)" }}>
      {items.map((t, i) => (
        <span
          key={t}
          className="flex flex-1 items-center justify-center gap-1 rounded-full py-[6px] text-[11px] font-semibold"
          style={i === active ? { background: APP.navy, color: "#fff" } : { color: APP.navy }}
        >
          {icons?.[i] && <Icon n={icons[i]} size={11} sw={2.3} />}
          {t}
        </span>
      ))}
    </div>
  );
}

export function DateChip({ children }: { children: ReactNode }) {
  return (
    <span className="mx-auto flex w-max items-center gap-1 rounded-full px-2.5 py-[3px] text-[10px] font-semibold" style={{ background: APP.chip, color: APP.blue }}>
      <Icon n="cal" size={10} sw={2.2} />
      {children}
    </span>
  );
}

export function SystemNote({ children }: { children: ReactNode }) {
  return (
    <span className="mx-auto flex w-max items-center gap-1 rounded-full bg-white px-2.5 py-[3px] text-[10px] font-medium" style={{ color: APP.muted }}>
      <Icon n="user" size={10} sw={2.2} />
      {children}
    </span>
  );
}

/** Message bubble: sent = blue (as in the app), received = white with sender name. */
export function Bubble({ from, text, time = "06:12 PM", className = "" }: { from?: Friend; text: string; time?: string; className?: string }) {
  if (!from)
    return (
      <div className={`ml-auto w-max max-w-[78%] rounded-[14px] rounded-br-[5px] px-3 py-1.5 text-white ${className}`} style={{ background: APP.blue }}>
        <p className="text-[12px] font-medium leading-snug">{text}</p>
        <p className="mt-0.5 flex items-center justify-end gap-0.5 text-[8px] text-white/80">
          {time} <Icon n="check" size={9} color="#fff" sw={2.6} />
        </p>
      </div>
    );
  return (
    <div className={`flex items-end gap-1.5 ${className}`}>
      <Avatar name={from} size={22} ring={false} />
      <div className="max-w-[78%] rounded-[14px] rounded-bl-[5px] bg-white px-3 py-1.5" style={{ boxShadow: "0 4px 10px -8px rgba(28,51,95,0.4)" }}>
        <p className="text-[9.5px] font-bold" style={{ color: FRIENDS[from] === "#F6C453" ? "#C8930F" : FRIENDS[from] }}>
          {from}
        </p>
        <p className="text-[12px] font-medium leading-snug">{text}</p>
        <p className="mt-0.5 text-right text-[8px]" style={{ color: APP.muted }}>
          {time}
        </p>
      </div>
    </div>
  );
}

/** Expense entry row (trip expense list pattern): icon tile · title / paid by / split · amount. */
export function ExpenseRow({ icon, tint, title, paidBy, split, amount }: { icon: string; tint: string; title: string; paidBy: string; split: string; amount: string }) {
  return (
    <Card className="flex items-center gap-2.5 px-3 py-2.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]" style={{ background: tint + "22", color: tint }}>
        <Icon n={icon} size={18} sw={2} />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[12.5px] font-bold">{title}</span>
        <span className="mt-0.5 flex items-center gap-1 text-[9.5px] font-medium" style={{ color: APP.muted }}>
          <Icon n="user" size={9} sw={2.3} /> {paidBy}
        </span>
        <span className="flex items-center gap-1 text-[9.5px] font-medium" style={{ color: APP.muted }}>
          <Icon n="users" size={9} sw={2.3} /> {split}
        </span>
      </span>
      <span className="text-[13px] font-bold" style={{ color: APP.blue }}>
        {amount}
      </span>
    </Card>
  );
}

/** List row with photo thumbnail (trips / chat lists). */
export function ThumbRow({ img, title, sub, meta, right, subColor }: { img: string; title: string; sub: ReactNode; meta?: string; right?: string; subColor?: string }) {
  return (
    <Card className="flex items-center gap-2.5 p-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt="" className="h-[46px] w-[46px] shrink-0 rounded-[10px] object-cover" />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="flex items-baseline gap-2">
          <span className="truncate text-[12.5px] font-bold">{title}</span>
          {right && (
            <span className="ml-auto shrink-0 text-[8.5px] font-medium" style={{ color: APP.muted }}>
              {right}
            </span>
          )}
        </span>
        {meta && (
          <span className="mt-0.5 flex items-center gap-1 text-[9.5px] font-medium" style={{ color: APP.muted }}>
            <Icon n="cal" size={9} sw={2.3} /> {meta}
          </span>
        )}
        <span className="mt-0.5 block truncate text-[10px] font-medium" style={{ color: subColor ?? APP.muted }}>
          {sub}
        </span>
      </span>
      <Icon n="chev" size={13} color={APP.muted} />
    </Card>
  );
}

/** Person balance row (Expenses › Friends pattern). */
export function BalanceRow({ name, owes, amount }: { name: Friend; owes: "you" | "them" | "settled"; amount?: string }) {
  return (
    <Card className="flex items-center gap-2.5 px-3 py-2.5">
      <Avatar name={name} size={30} ring={false} />
      <span className="flex-1 leading-tight">
        <span className="block text-[12.5px] font-bold">{name}</span>
        <span className="text-[10px] font-medium" style={{ color: APP.muted }}>
          {owes === "settled" ? "All settled up" : owes === "you" ? "Owes you " : "You owe "}
          {amount && (
            <b className="font-bold" style={{ color: owes === "you" ? APP.green : APP.red }}>
              {amount}
            </b>
          )}
        </span>
      </span>
      <Icon n="chev" size={13} color={APP.muted} />
    </Card>
  );
}

export function Art({ k, style, className = "" }: { k: keyof typeof ART; style?: CSSProperties; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={ART[k].src} alt="" draggable={false} className={`pointer-events-none select-none ${className}`} style={style} />;
}

/** Floating actions as in the app: small chat button above the blue "+" button (bottom-right). */
export function Fabs({ chat = true }: { chat?: boolean }) {
  return (
    <span className="absolute bottom-[12px] right-[12px] flex flex-col items-center gap-2.5">
      {chat && (
        <span className="grid h-[30px] w-[30px] place-items-center rounded-full bg-white" style={{ boxShadow: "0 6px 14px -8px rgba(28,51,95,0.5)", color: APP.blue }}>
          <Icon n="chat" size={15} sw={2.2} />
        </span>
      )}
      <span className="grid h-[42px] w-[42px] place-items-center rounded-full" style={{ background: APP.blue, boxShadow: "0 8px 18px -8px rgba(2,115,252,0.8)" }}>
        <Icon n="plus" size={20} color="#fff" sw={2.6} />
      </span>
    </span>
  );
}
