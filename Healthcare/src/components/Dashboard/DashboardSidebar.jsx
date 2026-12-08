import { useState } from "react";
import {
  Home,
  Heart,
  Gamepad2,
  User,
  LogOut,
  Menu,
  X,
  Trophy
} from "lucide-react";

const DashboardSidebar = ({ activeSection, setActiveSection, onLogout, onBackToHome, user }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [lastClick, setLastClick] = useState(0);

  const DEBOUNCE_MS = 200;

  const handleSectionClick = (id) => {
    const now = Date.now();
    if (now - lastClick < DEBOUNCE_MS) return;
    setLastClick(now);
    setActiveSection(id);
    setIsMobileMenuOpen(false);
  };

  const menuItems = [
    { id: "home", label: "Dashboard", icon: Home },
    { id: "mental-health", label: "Mental Health", icon: Heart },
    { id: "games", label: "Mental Health Games", icon: Gamepad2 },
    { id: "leaderboard", label: "Leaderboard", icon: Trophy },
    { id: "profile", label: "My Profile", icon: User },
  ];

  const SidebarContent = () => (
    <>
      {/* Brand Badge */}
      <div className="p-5 border-b-[3px] border-[#131126]">
        <button
          type="button"
          onClick={onBackToHome}
          className="w-full bg-[#E2F4EC] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-md px-4 py-2.5 font-pixel-title text-[13px] text-[#131126] text-center hover:bg-[#6BE8B9] transition"
        >
          VitalEase
        </button>
      </div>

      {/* User Info */}
      <div className="p-4 border-b-2 border-[#131126]/10">
        <div className="flex items-center gap-3 bg-[#D5C7FF] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg p-3">
          <div className="w-11 h-11 rounded-md bg-[#6847FF] border-2 border-[#131126] flex items-center justify-center text-white font-pixel-title text-sm shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="min-w-0">
            <p className="font-retro-mono font-bold text-xs text-[#131126] truncate">
              {user?.name || "User"}
            </p>
            <p className="font-retro-mono text-[11px] text-[#24213A]">Member</p>
          </div>
        </div>
      </div>

      {/* Menu Items */}
      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSectionClick(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 border-[#131126] font-retro-mono text-xs transition ${
                    isActive
                      ? "bg-[#6847FF] font-bold text-white shadow-[3px_3px_0_#131126]"
                      : "bg-white text-[#131126] shadow-[2px_2px_0_#131126] hover:bg-[#E2F4EC]"
                  }`}
                >
                  <Icon size={17} strokeWidth={2.25} />
                  <span>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout Button */}
      <div className="p-4 border-t-[3px] border-[#131126]">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-lg bg-[#FF85A6] hover:bg-[#f57396] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-[#131126] transition"
        >
          <LogOut size={17} strokeWidth={2.25} />
          <span>Logout</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        type="button"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        aria-label="Toggle dashboard menu"
        className="md:hidden fixed top-4 left-4 z-50 p-2.5 rounded-md bg-white border-2 border-[#131126] shadow-[3px_3px_0_#131126] text-[#131126] hover:bg-[#E2F4EC] transition"
      >
        {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-white border-r-[3px] border-[#131126] flex flex-col z-40 transition-transform duration-300 ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <SidebarContent />
      </aside>
    </>
  );
};

export default DashboardSidebar;
