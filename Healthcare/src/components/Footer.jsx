import styles from "../style";

/**
 * Structured dark landing footer with navigation links, crisis helpline,
 * tagline, and disclaimer.
 */
const Footer = ({ onGetStarted, isAuthenticated }) => (
  <footer className="w-full bg-[#121024] text-[#DCD9EE] pt-14 pb-12 px-6">
    <div className={`${styles.boxWidth} mx-auto`}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 pb-10 border-b border-white/10">
        {/* Brand Column */}
        <div>
          <span className="inline-block font-pixel-title text-sm text-white mb-3">
            VitalEase
          </span>
          <p className="font-retro-mono text-xs leading-relaxed text-[#DCD9EE]/85 max-w-xs">
            A gentle space for your mind. Walk quiet rooms, meet kind guides, and practise calm at your own pace.
          </p>
        </div>

        {/* Explore Links */}
        <div>
          <h4 className="font-retro-mono font-bold text-xs uppercase tracking-wider text-[#6BE8B9] mb-3.5">
            Explore
          </h4>
          <ul className="space-y-2.5 font-retro-mono text-xs">
            <li>
              <a href="#Rooms" className="hover:text-white transition">
                Rooms
              </a>
            </li>
            <li>
              <a href="#Features" className="hover:text-white transition">
                Features
              </a>
            </li>
            <li>
              <a href="#Guides" className="hover:text-white transition">
                Guides
              </a>
            </li>
            <li>
              <a href="#FAQ" className="hover:text-white transition">
                FAQ
              </a>
            </li>
          </ul>
        </div>

        {/* Support Column */}
        <div>
          <h4 className="font-retro-mono font-bold text-xs uppercase tracking-wider text-[#6BE8B9] mb-3.5">
            Support
          </h4>
          <ul className="space-y-2.5 font-retro-mono text-xs">
            <li>
              <a href="tel:14416" className="hover:text-white transition">
                Tele-MANAS: 14416 (24/7)
              </a>
            </li>
            <li>
              <a href="#FAQ" className="hover:text-white transition">
                Is this therapy?
              </a>
            </li>
            {onGetStarted && (
              <li>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="hover:text-white transition underline decoration-[#6BE8B9]"
                >
                  {isAuthenticated ? "Open Dashboard" : "Sign In / Create Account"}
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Bottom Tagline & Disclaimer */}
      <div className="pt-8 text-center">
        <p className="font-pixel-title text-xs sm:text-sm text-[#6BE8B9] leading-relaxed">
          Feel better, one step at a time.
        </p>
        <p className="font-retro-mono text-[11px] sm:text-xs text-[#DCD9EE]/90 max-w-2xl mx-auto mt-3.5 leading-relaxed">
          VitalEase offers emotional support and self-help tools through play. It is not a substitute for professional care. In a crisis, call Tele-MANAS at 14416.
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
