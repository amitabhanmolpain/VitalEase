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
      <div className="p-5 border-b-[3px] border-[#14120F]">
        <button
          type="button"
          onClick={onBackToHome}
          className="w-full bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md px-4 py-2.5 font-pixel-title text-[13px] text-[#14120F] text-center hover:bg-[#FDF5DC] transition"
        >
          VitalEase
        </button>
      </div>

      {/* User Info */}
      <div className="p-4 border-b-2 border-[#14120F]/15">
        <div className="flex items-center gap-3 bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg p-3">
          <div className="w-11 h-11 rounded-md bg-[#F5B700] border-2 border-[#14120F] flex items-center justify-center text-[#14120F] font-pixel-title text-sm shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="min-w-0">
            <p className="font-retro-mono font-bold text-xs text-[#14120F] truncate">
              {user?.name || "User"}
            </p>
            <p className="font-retro-mono text-[11px] text-[#574E42]">Member</p>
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
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 border-[#14120F] font-retro-mono text-xs transition ${
                    isActive
                      ? "bg-[#F5B700] font-bold text-[#14120F] shadow-[3px_3px_0_#14120F]"
                      : "bg-white text-[#14120F] shadow-[2px_2px_0_#14120F] hover:bg-[#FDF5DC]"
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
      <div className="p-4 border-t-[3px] border-[#14120F]">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-lg bg-[#FF7466] hover:bg-[#f26455] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] font-retro-mono font-bold text-xs text-[#14120F] transition"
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
        className="md:hidden fixed top-4 left-4 z-50 p-2.5 rounded-md bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] text-[#14120F] hover:bg-[#FDF5DC] transition"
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
        className={`fixed top-0 left-0 h-full w-64 bg-[#FDF6DE] border-r-[3px] border-[#14120F] flex flex-col z-40 transition-transform duration-300 ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <SidebarContent />
      </aside>
    </>
  );
};

export default DashboardSidebar;
