import { useRef } from "react";
import {
  Heart,
  Gamepad2,
  Trophy,
  User,
  Lightbulb,
  CheckCircle
} from "lucide-react";

const DashboardHome = ({ user, setActiveSection }) => {
  const lastClickRef = useRef(0);

  let arrivalMood = null;
  try {
    arrivalMood = localStorage.getItem("vitalease_arrival_mood");
  } catch {
    arrivalMood = null;
  }

  const quickActions = [
    {
      id: 1,
      title: "Mental Health Support",
      description: "Check-in results, journal & calm tools",
      icon: Heart,
      cardBg: "bg-[#FDD0DC]",
      iconBg: "bg-white",
      action: "mental-health",
    },
    {
      id: 2,
      title: "Mental Health Games",
      description: "Sanctuary Suites, Clarity Strike & Tree",
      icon: Gamepad2,
      cardBg: "bg-[#6BE8B9]",
      iconBg: "bg-white",
      action: "games",
    },
    {
      id: 3,
      title: "Wellness Leaderboard",
      description: "Track your calming progress & badges",
      icon: Trophy,
      cardBg: "bg-[#BCE0FD]",
      iconBg: "bg-white",
      action: "leaderboard",
    },
    {
      id: 4,
      title: "My Profile",
      description: "View and update your profile",
      icon: User,
      cardBg: "bg-[#D5C7FF]",
      iconBg: "bg-white",
      action: "profile",
    },
  ];

  const healthTips = [
    "Stay hydrated - drink at least 8 glasses of water daily",
    "Get 7-9 hours of quality sleep each night",
    "Take short breaks every hour if working at a desk",
    "Practice deep breathing for stress relief",
  ];

  const handleQuickAction = (targetSection) => {
    const now = Date.now();
    if (now - lastClickRef.current < 200) return;
    lastClickRef.current = now;
    setActiveSection(targetSection);
  };

  return (
    <div className="space-y-9 max-w-6xl">
      {/* Welcome Banner */}
      <div className="bg-[#6847FF] border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-xl p-7 sm:p-9 text-white">
        <h1 className="font-pixel-title text-[20px] sm:text-[26px] leading-[1.45] mb-3">
          Welcome back, {user?.name || "User"}!
        </h1>
        <p className="font-retro-mono text-xs sm:text-[14px] leading-relaxed text-white/90">
          How are you feeling today? Take your time and go at your own pace.
        </p>
        {arrivalMood && (
          <div className="mt-4 inline-flex items-center gap-2 bg-[#6BE8B9] border-2 border-[#131126] shadow-[2px_2px_0_#131126] rounded-md px-3.5 py-1.5 font-retro-mono text-xs font-bold text-[#131126]">
            <span>Today&apos;s mood:</span>
            <span className="underline decoration-2">{arrivalMood}</span>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-pixel-title text-base sm:text-lg text-[#131126] mb-5">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => handleQuickAction(action.action)}
                className={`${action.cardBg} border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 text-left transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#131126] active:translate-x-[1px] active:translate-y-[1px]`}
              >
                <div
                  className={`w-12 h-12 rounded-lg ${action.iconBg} border-2 border-[#131126] shadow-[2px_2px_0_#131126] flex items-center justify-center mb-4`}
                >
                  <Icon size={22} className="text-[#131126]" strokeWidth={2.25} />
                </div>
                <h3 className="font-retro-mono font-bold text-[15px] text-[#131126] mb-2">
                  {action.title}
                </h3>
                <p className="font-retro-mono text-xs leading-relaxed text-[#24213A]">
                  {action.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Health Tips */}
      <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-7">
        <h2 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-5 flex items-center gap-3">
          <span className="w-9 h-9 rounded-md bg-[#F9C82E] border-2 border-[#131126] flex items-center justify-center shrink-0">
            <Lightbulb size={18} className="text-[#131126]" strokeWidth={2.25} />
          </span>
          <span>Daily Health Tips</span>
        </h2>
        <ul className="space-y-3.5">
          {healthTips.map((tip, index) => (
            <li
              key={index}
              className="flex items-start gap-3 font-retro-mono text-xs sm:text-[13px] text-[#24213A]"
            >
              <span className="w-5 h-5 rounded bg-[#6BE8B9] border border-[#131126] flex items-center justify-center mt-0.5 shrink-0">
                <CheckCircle size={13} className="text-[#131126]" strokeWidth={2.5} />
              </span>
              <span className="leading-relaxed">{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default DashboardHome;
