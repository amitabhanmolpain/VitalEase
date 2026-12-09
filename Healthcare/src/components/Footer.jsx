import { PhoneCall, Heart, Sparkles } from "lucide-react";
import styles from "../style";

/**
 * Clean VitalEase light-theme neo-brutalist footer matching the landing page:
 * crisp white surface, pastel accent cards, #131126 borders & offset shadows,
 * navigation links, 24/7 Tele-MANAS support pill, and calm disclaimer.
 */
const Footer = ({ onGetStarted, isAuthenticated }) => (
  <footer className="w-full bg-white border-t-[3px] border-[#131126] text-[#131126] pt-14 pb-10 px-6">
    <div className={`${styles.boxWidth} mx-auto`}>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b-2 border-[#131126]/15">
        {/* Brand Column */}
        <div className="md:col-span-5 flex flex-col items-start">
          <a
            href="#home"
            className="inline-flex items-center gap-2 bg-[#E2F4EC] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-md px-4 py-2 font-pixel-title text-xs sm:text-sm text-[#131126] hover:bg-[#6BE8B9] transition mb-4"
          >
            <Sparkles className="w-4 h-4 text-[#6847FF]" />
            <span>VitalEase</span>
          </a>
          <p className="font-retro-mono text-xs sm:text-[13px] leading-relaxed text-[#24213A] max-w-sm">
            A gentle space for your mind. Walk quiet rooms, meet caring guides, and practise calm at your own pace.
          </p>
          {onGetStarted && (
            <button
              type="button"
              onClick={onGetStarted}
              className="mt-5 bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-md px-4 py-2 font-retro-mono font-bold text-xs text-white transition"
            >
              {isAuthenticated ? "Open Dashboard →" : "Enter Reframe Castle →"}
            </button>
          )}
        </div>

        {/* Explore Links */}
        <div className="md:col-span-3">
          <span className="inline-block px-2.5 py-1 bg-[#D5C7FF] border-2 border-[#131126] shadow-[2px_2px_0_#131126] rounded-md font-retro-mono font-bold text-[11px] uppercase tracking-wider text-[#131126] mb-4">
            Explore
          </span>
          <ul className="space-y-2.5 font-retro-mono text-xs font-bold text-[#24213A]">
            <li>
              <a href="#Rooms" className="hover:text-[#6847FF] transition">
                Rooms &amp; Sanctuary
              </a>
            </li>
            <li>
              <a href="#Features" className="hover:text-[#6847FF] transition">
                Why Games Help
              </a>
            </li>
            <li>
              <a href="#Guides" className="hover:text-[#6847FF] transition">
                Meet Your Guides
              </a>
            </li>
            <li>
              <a href="#FAQ" className="hover:text-[#6847FF] transition">
                FAQ &amp; Care Limits
              </a>
            </li>
          </ul>
        </div>

        {/* 24/7 Support Card */}
        <div className="md:col-span-4">
          <div className="bg-[#FDD0DC] border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-5">
            <div className="flex items-center gap-2 mb-2.5">
              <div className="w-8 h-8 rounded-lg bg-white border-2 border-[#131126] flex items-center justify-center text-[#131126]">
                <PhoneCall className="w-4 h-4" />
              </div>
              <h4 className="font-retro-mono font-bold text-xs uppercase tracking-wider text-[#131126]">
                24/7 Real Support
              </h4>
            </div>
            <p className="font-retro-mono text-xs text-[#24213A] leading-relaxed mb-3">
              If you are feeling overwhelmed or in crisis, please speak to a real counselor anytime:
            </p>
            <a
              href="tel:14416"
              className="inline-flex items-center gap-2 bg-white hover:bg-[#FFF6D6] border-2 border-[#131126] shadow-[2px_2px_0_#131126] rounded-md px-3.5 py-1.5 font-retro-mono font-bold text-xs text-[#131126] transition"
            >
              <span>Tele-MANAS: 14416 (Free)</span>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Calm Banner & Disclaimer */}
      <div className="pt-8 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E2F4EC] border-2 border-[#131126] shadow-[3px_3px_0_#131126] mb-4">
          <Heart className="w-3.5 h-3.5 text-[#6847FF] fill-[#6847FF]" />
          <p className="font-pixel-title text-[10px] sm:text-xs text-[#131126]">
            Feel better, one step at a time.
          </p>
        </div>
        <p className="font-retro-mono text-[11px] sm:text-xs text-[#4C476B] max-w-2xl leading-relaxed">
          VitalEase offers emotional support and self-help tools through gentle play. It is not a substitute for professional medical care.
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
