/** The four friends in the story. Sample names for the prototype. */
export const FRIENDS = {
  arun: { name: "Arun", initial: "A", tone: "bg-[#0273FC]" },
  priya: { name: "Priya", initial: "P", tone: "bg-[#1B335E]" },
  kavin: { name: "Kavin", initial: "K", tone: "bg-[#5a86c4]" },
  nila: { name: "Nila", initial: "N", tone: "bg-[#9a8fb3]" },
} as const;

export type FriendId = keyof typeof FRIENDS;
export const FRIEND_IDS = Object.keys(FRIENDS) as FriendId[];

export function Avatar({ id, size = 32, ring = false }: { id: FriendId; size?: number; ring?: boolean }) {
  const f = FRIENDS[id];
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${f.tone} ${ring ? "ring-2 ring-white" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {f.initial}
    </span>
  );
}
