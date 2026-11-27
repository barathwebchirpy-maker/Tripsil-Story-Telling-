import type { WidgetKind } from "@/journey/config";
import { ASSETS } from "@/assets";

/**
 * Phone frame on each feature board.
 * Shows the real Tripsil app screenshot from ASSETS.appScreens when supplied.
 * Until then it shows a neutral skeleton — deliberately not a recreation of the app UI.
 */
export default function AppPreview({ kind }: { kind: WidgetKind }) {
  const screen = ASSETS.appScreens[kind];
  return (
    <div className="relative h-[520px] w-[258px] shrink-0 rounded-[44px] bg-[#0e1726] p-[7px] shadow-[0_30px_60px_-30px_rgba(27,51,94,0.55)]">
      <div className="relative h-full w-full overflow-hidden rounded-[37px] bg-[#f4f6f9]">
        {screen ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={screen} alt="" className="h-full w-full object-cover" />
        ) : (
          <Placeholder />
        )}
        <span className="absolute left-1/2 top-[9px] h-[22px] w-[74px] -translate-x-1/2 rounded-full bg-[#0e1726]" />
      </div>
    </div>
  );
}

function Placeholder() {
  const block = "rounded-xl bg-[#1B335E]/[0.07]";
  return (
    <div className="flex h-full flex-col gap-3 px-4 pb-6 pt-14" title="Placeholder — real Tripsil app screenshot required">
      <div className={`${block} h-5 w-2/3`} />
      <div className={`${block} h-24`} />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="preview-row flex items-center gap-3" style={{ animationDelay: `${0.2 + i * 0.1}s` }}>
          <div className="h-9 w-9 shrink-0 rounded-full bg-[#0273FC]/15" />
          <div className="flex-1 space-y-1.5">
            <div className={`${block} h-2.5 w-4/5`} />
            <div className={`${block} h-2.5 w-1/2`} />
          </div>
        </div>
      ))}
      <div className="mt-auto text-center text-[10px] font-medium uppercase tracking-[0.18em] text-[#1B335E]/30">App screen</div>
    </div>
  );
}
