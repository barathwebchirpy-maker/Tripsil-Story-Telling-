import Logo from "../Logo";

/** Header (Phase 1 placement: always visible, top-left). */
export default function Header() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-5 sm:px-10 sm:py-7">
      {/* Frosted backing (same chrome as the journey controls) keeps the official logo legible over
          bright sky and dark foliage at every hero angle and along the drive. Logo artwork unchanged. */}
      <span className="flex items-center rounded-full border border-white/60 bg-white/75 px-4 py-2 shadow-[0_6px_24px_-12px_rgba(27,51,94,0.45)] backdrop-blur-md">
        <Logo size={26} />
      </span>
    </header>
  );
}
