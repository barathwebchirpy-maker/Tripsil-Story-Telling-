import type { Metadata } from "next";
import { CREDITS } from "@/credits";

export const metadata: Metadata = {
  title: "Credits — Tripsil",
  description: "Third-party asset attribution for the Beyond the Trip experience.",
};

/** Public attribution page (CC-BY requirements). Linked from the journey's closing card. */
export default function CreditsPage() {
  return (
    // The experience disables page scroll globally; this page scrolls inside its own container.
    <main className="fixed inset-0 overflow-y-auto bg-white text-navy">
      <div className="mx-auto max-w-[760px] px-6 py-16 sm:py-24">
        <a href="/" className="text-[14px] font-semibold text-blue underline-offset-4 hover:underline">
          ← Back to the journey
        </a>
        <h1 className="mt-6 text-[36px] font-bold leading-tight tracking-[-0.02em] sm:text-[44px]">Credits</h1>
        <p className="mt-3 text-[16px] font-medium leading-relaxed text-navy/70">
          This experience uses the following third-party assets. Items under Creative Commons Attribution are credited as their licence requires;
          public-domain (CC0) items are credited as a courtesy.
        </p>
        <ul className="mt-10 space-y-6">
          {CREDITS.map((c) => (
            <li key={c.source} className="rounded-2xl border border-navy/10 p-5">
              <h2 className="text-[17px] font-semibold">{c.asset}</h2>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[14px] font-medium text-navy/75">
                <dt className="text-navy/50">Creator</dt>
                <dd>{c.creator}</dd>
                <dt className="text-navy/50">Source</dt>
                <dd>
                  <a href={c.source} className="break-all text-blue underline-offset-2 hover:underline" rel="noopener noreferrer">
                    {c.source}
                  </a>
                </dd>
                <dt className="text-navy/50">Licence</dt>
                <dd>
                  <a href={c.licenceUrl} className="text-blue underline-offset-2 hover:underline" rel="noopener noreferrer">
                    {c.licence}
                  </a>
                </dd>
                {c.modifications && (
                  <>
                    <dt className="text-navy/50">Changes</dt>
                    <dd>{c.modifications}</dd>
                  </>
                )}
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
