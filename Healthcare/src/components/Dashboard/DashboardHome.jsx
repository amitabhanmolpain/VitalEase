import { useRef } from "react";
import {
  Heart,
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
      description: "Calm rooms, reflections & gentle games",
      icon: Heart,
      cardBg: "bg-[#FF7466]",
      iconBg: "bg-white",
      action: "mental-health",
    },
    {
      id: 2,
      title: "Wellness Leaderboard",
      description: "Track your calming progress & badges",
      icon: Trophy,
      cardBg: "bg-[#FDF5DC]",
      iconBg: "bg-[#F5B700]",
      action: "leaderboard",
    },
    {
      id: 3,
      title: "My Profile",
      description: "View and update your profile",
      icon: User,
      cardBg: "bg-white",
      iconBg: "bg-[#FBF0D1]",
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
      <div className="bg-[#F5B700] border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl p-7 sm:p-9">
        <h1 className="font-pixel-title text-[20px] sm:text-[26px] leading-[1.45] text-[#14120F] mb-3">
          Welcome back, {user?.name || "User"}!
        </h1>
        <p className="font-retro-mono text-xs sm:text-[14px] leading-relaxed text-[#242019]">
          How are you feeling today? Take your time and go at your own pace.
        </p>
        {arrivalMood && (
          <div className="mt-4 inline-flex items-center gap-2 bg-white border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] rounded-md px-3.5 py-1.5 font-retro-mono text-xs font-bold text-[#14120F]">
            <span>Today&apos;s mood:</span>
            <span className="underline decoration-2">{arrivalMood}</span>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-pixel-title text-base sm:text-lg text-[#14120F] mb-5">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => handleQuickAction(action.action)}
                className={`${action.cardBg} border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 text-left transition hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#14120F] active:translate-x-[1px] active:translate-y-[1px]`}
              >
                <div
                  className={`w-12 h-12 rounded-lg ${action.iconBg} border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] flex items-center justify-center mb-4`}
                >
                  <Icon size={22} className="text-[#14120F]" strokeWidth={2.25} />
                </div>
                <h3 className="font-retro-mono font-bold text-[15px] text-[#14120F] mb-2">
                  {action.title}
                </h3>
                <p className="font-retro-mono text-xs leading-relaxed text-[#242019]">
                  {action.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Health Tips */}
      <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-7">
        <h2 className="font-pixel-title text-sm sm:text-base text-[#14120F] mb-5 flex items-center gap-3">
          <span className="w-9 h-9 rounded-md bg-[#F5B700] border-2 border-[#14120F] flex items-center justify-center shrink-0">
            <Lightbulb size={18} className="text-[#14120F]" strokeWidth={2.25} />
          </span>
          <span>Daily Health Tips</span>
        </h2>
        <ul className="space-y-3.5">
          {healthTips.map((tip, index) => (
            <li
              key={index}
              className="flex items-start gap-3 font-retro-mono text-xs sm:text-[13px] text-[#242019]"
            >
              <CheckCircle
                size={18}
                className="text-[#14120F] mt-0.5 flex-shrink-0"
                strokeWidth={2.25}
              />
              <span className="leading-relaxed">{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default DashboardHome;
