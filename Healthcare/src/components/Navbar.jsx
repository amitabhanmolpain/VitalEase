import { useState } from "react";
import { Menu, X, PhoneCall } from "lucide-react";

/**
 * Top navigation bar matching the warm retro pixel landing header.
 * Includes anchor links, a crisis helpline modal ("Need help now?"),
 * and a Sign In / Dashboard button at the end.
 */
const Navbar = ({ isAuthenticated, onGetStarted }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [crisisModalOpen, setCrisisModalOpen] = useState(false);

  return (
    <>
      <div className="w-full flex items-center justify-between py-4 border-b-2 border-[#14120F]/15">
        {/* Brand Badge */}
        <a
          href="#home"
          className="inline-flex items-center bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md px-4 py-2 font-pixel-title text-[12px] sm:text-[13px] text-[#14120F] hover:bg-[#FDF5DC] transition"
        >
          VitalEase
        </a>

        {/* Desktop Actions */}
        <div className="hidden sm:flex items-center gap-3">
          <a
            href="#Rooms"
            className="bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md px-4 py-2 font-retro-mono font-bold text-xs text-[#14120F] hover:bg-[#FDF5DC] transition"
          >
            Rooms
          </a>
          <a
            href="#Guides"
            className="bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md px-4 py-2 font-retro-mono font-bold text-xs text-[#14120F] hover:bg-[#FDF5DC] transition"
          >
            Guides
          </a>
          <button
            type="button"
            onClick={() => setCrisisModalOpen(true)}
            className="bg-[#FF7466] hover:bg-[#f26455] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md px-4 py-2 font-retro-mono font-bold text-xs text-[#14120F] transition"
          >
            Need help now?
          </button>
          <button
            type="button"
            onClick={onGetStarted}
            className="bg-[#F5B700] hover:bg-[#e8ae00] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md px-4 py-2 font-retro-mono font-bold text-xs text-[#14120F] transition"
          >
            {isAuthenticated ? "Dashboard" : "Sign In"}
          </button>
        </div>

        {/* Mobile Menu Toggle */}
        <div className="sm:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="bg-white border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] rounded-md p-2 text-[#14120F]"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="sm:hidden mt-3 bg-white border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-md p-4 flex flex-col gap-2.5">
          <a
            href="#Rooms"
            onClick={() => setMobileOpen(false)}
            className="font-retro-mono font-bold text-xs text-[#14120F] py-1.5 border-b border-[#14120F]/15"
          >
            Rooms
          </a>
          <a
            href="#Guides"
            onClick={() => setMobileOpen(false)}
            className="font-retro-mono font-bold text-xs text-[#14120F] py-1.5 border-b border-[#14120F]/15"
          >
            Guides
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setCrisisModalOpen(true);
            }}
            className="bg-[#FF7466] border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] rounded-md px-3 py-2 font-retro-mono font-bold text-xs text-[#14120F] text-center mt-1"
          >
            Need help now?
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onGetStarted?.();
            }}
            className="bg-[#F5B700] border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] rounded-md px-3 py-2 font-retro-mono font-bold text-xs text-[#14120F] text-center"
          >
            {isAuthenticated ? "Dashboard" : "Sign In"}
          </button>
        </div>
      )}

      {/* Immediate Support Modal */}
      {crisisModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4">
          <div className="w-full max-w-md bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-lg p-6 text-[#14120F]">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-5 h-5 text-[#c73c2e]" />
                <h3 className="font-pixel-title text-sm leading-snug">Immediate Support</h3>
              </div>
              <button
                type="button"
                onClick={() => setCrisisModalOpen(false)}
                aria-label="Close support dialog"
                className="bg-white border-2 border-[#14120F] rounded p-1 hover:bg-[#F5B700] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-retro-mono text-xs leading-relaxed text-[#2C261F] mb-4">
              You don&apos;t have to carry everything alone. VitalEase offers emotional support and self-help tools, and is not a substitute for professional care.
            </p>
            <div className="bg-white border-2 border-[#14120F] rounded-md p-4 space-y-2 mb-4 font-retro-mono text-xs">
              <p className="font-bold">India — Tele-MANAS (24/7 Free Mental Health Helpline)</p>
              <p className="text-sm font-bold text-[#c73c2e]">Call: 14416 or 1-800-891-4416</p>
              <p className="text-[#453D32] pt-1">
                Outside India? Please contact your local emergency number or reach out to a trusted person nearby.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCrisisModalOpen(false)}
              className="w-full bg-[#F5B700] hover:bg-[#e8ae00] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md py-2.5 font-retro-mono font-bold text-xs"
            >
              Back to VitalEase
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
