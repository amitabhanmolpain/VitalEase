import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";

const BREATH_PHASES = ["Breathe in...", "Hold gently...", "Breathe out..."];

/**
 * Gold pre-footer callout banner ("Ready when you are.") with an optional
 * clickable calming Breathe box.
 */
const CTA = ({ onGetStarted }) => {
  const [breathing, setBreathing] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);

  useEffect(() => {
    if (!breathing) {
      setPhaseIdx(0);
      return;
    }
    const interval = setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % BREATH_PHASES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [breathing]);

  return (
    <section className="w-full bg-[#6847FF] border-t-[3px] border-b-[3px] border-[#131126] py-24 md:py-32 px-6">
      <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center sm:items-center gap-8 sm:gap-14">
        <button
          type="button"
          onClick={() => setBreathing((prev) => !prev)}
          title={breathing ? "Click to pause breathing prompt" : "Click for a quiet breathing cue"}
          className={`w-[140px] h-[140px] shrink-0 rounded-lg border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] flex items-center justify-center font-retro-mono font-bold text-sm text-[#131126] transition-all duration-700 ${
            breathing ? "bg-[#6BE8B9] scale-105" : "bg-[#E2F4EC] hover:bg-[#d1eee1]"
          }`}
        >
          <span className="px-2 text-center leading-snug">
            {breathing ? BREATH_PHASES[phaseIdx] : "Breathe"}
          </span>
        </button>

        <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
          <h2 className="font-pixel-title text-[24px] sm:text-[28px] leading-[1.45] text-white">
            Ready when you
            <br />
            are.
          </h2>
          <p className="font-retro-mono text-xs sm:text-[14px] leading-[1.7] text-white/90 mt-4 max-w-[460px]">
            Walk through a quiet palace, meet kind guides and try small, calming exercises.
          </p>
          <button
            type="button"
            onClick={onGetStarted}
            className="mt-7 bg-[#6BE8B9] hover:bg-[#57dca9] border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-md px-7 py-3.5 font-retro-mono font-bold text-sm text-[#131126] inline-flex items-center gap-1.5 transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#131126]"
          >
            <span>Step inside</span>
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default CTA;
