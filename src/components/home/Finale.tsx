import { NAV, SOCIAL, STORE, SUPPORT_EMAIL, V1 } from "./content";
import { Eyebrow, H2, Icon, Lead, Section, StoreButtons } from "./ui";

/**
 * Chapters 07–10: the conventional homepage ending (How it works → Who it's for → Trust & FAQ →
 * Download → footer). H02 skeleton with verified content only; visuals pending (H05).
 */

export function HowItWorks() {
  const steps = [
    { n: "01", t: "Create", b: "Start a trip — solo or with others — or an expense group, an album or a chat. No trip needed for everyday use." },
    { n: "02", t: "Invite", b: "Invite your travel companions, friends or roommates to join." },
    { n: "03", t: "Collaborate", b: "Plan the itinerary, split costs, share photos and talk it through — together, in one app." },
  ];
  return (
    <Section id="how-it-works">
      <Eyebrow>How it works</Eyebrow>
      <H2>Three steps to a shared plan.</H2>
      <ol className="mt-14 grid gap-6 md:grid-cols-3">
        {steps.map((s) => (
          <li key={s.n} className="rounded-3xl bg-blush p-7">
            <span className="text-[14px] font-bold tabular-nums text-blue">{s.n}</span>
            <h3 className="mt-3 text-[24px] font-bold tracking-[-0.02em]">{s.t}</h3>
            <p className="mt-2 text-[15px] font-medium leading-relaxed text-navy/65">{s.b}</p>
            <div className="mt-6 grid h-40 place-items-center rounded-2xl border border-dashed border-navy/15 text-[11px] font-semibold uppercase tracking-[0.14em] text-navy/35">
              2.0 onboarding screen pending
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function WhoItsFor() {
  const groups = [
    { t: "Friends", b: "Weekend getaways, reunions and the dinner bill after." },
    { t: "Families", b: "Holidays planned together, costs kept clear." },
    { t: "Group travellers", b: "Single or multi-destination trips with everyone in the loop." },
    { t: "Events & celebrations", b: "Birthdays, bachelorettes and get-togethers." },
    { t: "Roommates & everyday groups", b: "Rent, groceries and shared bills — no trip required." },
    { t: "Solo travelers & couples", b: "Your own itinerary, organized day by day." },
  ];
  return (
    <Section id="who-its-for" tone="blush">
      <Eyebrow>Who it&apos;s for</Eyebrow>
      <H2>Built for every kind of group.</H2>
      <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => (
          <li key={g.t} className="rounded-3xl bg-white p-7">
            <h3 className="text-[20px] font-bold">{g.t}</h3>
            <p className="mt-2 text-[15px] font-medium leading-relaxed text-navy/65">{g.b}</p>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.14em] text-navy/40">Lifestyle photography pending</p>
    </Section>
  );
}

/** Answers are limited to the Tripsil 2.0 client brief (no unverified V1 claims). */
const FAQ = [
  { q: "Is Tripsil only for trips?", a: "No. You can split everyday expenses, share albums and chat with friends without creating a trip." },
  { q: "Can we split costs in different currencies?", a: "Yes. Expenses and balances can be tracked across multiple currencies, with totals shown by currency." },
  { q: "Who can see our photos?", a: "You do the choosing: photos are shared with selected participants rather than automatically with everyone." },
  { q: "Can I plan a trip with several destinations?", a: "Yes. Single or multiple destinations live in one unified, day-by-day timeline." },
  { q: "Is Tripsil available on iPhone and Android?", a: "Yes. Tripsil 2.0 is available on iOS and Android." },
];

export function TrustAndFaq() {
  return (
    <Section id="faq">
      <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <Eyebrow>Questions</Eyebrow>
          <H2>Good to know.</H2>
          <Lead>
            More answers on the{" "}
            <a href={V1.faq} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue underline-offset-4 hover:underline">
              FAQ page
            </a>{" "}
            or write to{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-blue underline-offset-4 hover:underline">
              {SUPPORT_EMAIL}
            </a>
            .
          </Lead>
          <div className="mt-10 rounded-3xl border border-dashed border-navy/20 p-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-navy/45">Reviews</p>
            <p className="mt-2 text-[15px] font-medium text-navy/60">Verified reviews will appear here once approved by Tripsil.</p>
          </div>
          <p className="mt-6 text-[15px] font-medium text-navy/60">
            Made by the Tripsil team in Bangalore, India.{" "}
            <a href={V1.about} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue underline-offset-4 hover:underline">
              About us
            </a>
          </p>
        </div>
        <div className="divide-y divide-navy/10 border-y border-navy/10">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[18px] font-semibold">
                {f.q}
                <span aria-hidden className="text-[22px] font-medium text-blue transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-[60ch] text-[16px] font-medium leading-relaxed text-navy/65">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function DownloadSection() {
  return (
    <Section id="download" tone="navy">
      <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Eyebrow light>Download Tripsil</Eyebrow>
          <H2 className="text-white">Plan trips. Split expenses. Share photos. Together!</H2>
          <p className="mt-5 max-w-[52ch] text-[18px] font-medium leading-relaxed text-white/75">
            Organize your itineraries, track who owes what, preserve your memories and stay connected — all in one app.
          </p>
          <StoreButtons light className="mt-10" />
          <p className="mt-4 text-[12px] font-medium text-white/40">Official store badges pending from Tripsil.</p>
        </div>
        <ul className="grid grid-cols-2 gap-3">
          {[
            ["route", "Trip Planner"],
            ["wallet", "Split Expenses"],
            ["image", "Photo Sharing"],
            ["chat", "Chat"],
          ].map(([i, l]) => (
            <li key={l} className="rounded-3xl bg-white/[0.07] p-6">
              <Icon name={i as "route"} className="h-7 w-7 text-[#8CCBFF]" />
              <span className="mt-4 block text-[17px] font-semibold text-white">{l}</span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

export function Footer() {
  const link = "text-[14px] font-medium text-navy/65 hover:text-navy";
  return (
    <footer className="bg-white text-navy">
      <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-6 py-16 sm:px-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <p className="text-[20px] font-bold">Tripsil — Trips Simplified</p>
          <p className="mt-3 max-w-[34ch] text-[14px] font-medium leading-relaxed text-navy/60">
            One app for the entire trip — and everyday life with friends.
          </p>
          <ul className="mt-6 flex gap-4">
            {SOCIAL.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className={link}>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label="Footer — website">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-navy/40">Website</p>
          <ul className="mt-4 space-y-2.5">
            {NAV.map((n) => (
              <li key={n.label}>
                <a href={n.href} {...(n.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={link}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Footer — download and support">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-navy/40">Get the app</p>
          <ul className="mt-4 space-y-2.5">
            <li>
              <a href={STORE.appStore} target="_blank" rel="noopener noreferrer" className={link}>
                App Store
              </a>
            </li>
            <li>
              <a href={STORE.googlePlay} target="_blank" rel="noopener noreferrer" className={link}>
                Google Play
              </a>
            </li>
            <li>
              <a href={`mailto:${SUPPORT_EMAIL}`} className={link}>
                Support
              </a>
            </li>
            <li>
              <a href={V1.contact} target="_blank" rel="noopener noreferrer" className={link}>
                Contact
              </a>
            </li>
          </ul>
        </nav>
        <nav aria-label="Footer — legal">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-navy/40">Legal</p>
          <ul className="mt-4 space-y-2.5">
            <li>
              <a href={V1.privacy} target="_blank" rel="noopener noreferrer" className={link}>
                Privacy Policy
              </a>
            </li>
            <li>
              <a href={V1.terms} target="_blank" rel="noopener noreferrer" className={link}>
                Terms of Service
              </a>
            </li>
            <li>
              <a href="/credits" className={link}>
                Asset credits
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-navy/10">
        <p className="mx-auto w-full max-w-[1200px] px-6 py-6 text-[13px] font-medium text-navy/50 sm:px-10">© 2026 Tripsil — Trips Simplified. All rights reserved.</p>
      </div>
    </footer>
  );
}

/** The whole homepage ending, in order. */
export default function Finale() {
  return (
    <div className="text-navy">
      <HowItWorks />
      <WhoItsFor />
      <TrustAndFaq />
      <DownloadSection />
      <Footer />
    </div>
  );
}
