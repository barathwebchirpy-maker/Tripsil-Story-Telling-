import Logo from "../Logo";

/** Header (Phase 1 placement: always visible, top-left). */
export default function Header() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-5 sm:px-10 sm:py-7">
      <Logo size={30} />
    </header>
  );
}
