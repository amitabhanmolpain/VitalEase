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

  const quickActions = [
    {
      id: 1,
      title: "Mental Health Support",
      description: "We're here for you",
      icon: Heart,
      color: "from-pink-500 to-rose-500",
      action: "mental-health",
    },
    {
      id: 2,
      title: "Wellness Leaderboard",
      description: "Track your calming progress & badges",
      icon: Trophy,
      color: "from-amber-500 to-orange-500",
      action: "leaderboard",
    },
    {
      id: 3,
      title: "My Profile",
      description: "View and update your profile",
      icon: User,
      color: "from-blue-500 to-cyan-500",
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
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600/20 to-green-600/20 rounded-2xl p-8 backdrop-blur-sm border border-white/10 shadow-xl">
        <h1 className="font-poppins font-bold text-4xl text-white mb-3">
          Welcome back, {user?.name || "User"}!
        </h1>
        <p className="text-gray-200 text-lg">
          How are you feeling today? Let us help you stay healthy.
        </p>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-poppins font-semibold text-2xl text-white mb-6">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                onClick={() => handleQuickAction(action.action)}
                className="group p-6 rounded-2xl bg-white/5 backdrop-blur-sm hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all duration-300 text-left hover:scale-105 hover:shadow-2xl"
              >
                <div
                  className={`w-14 h-14 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg`}
                >
                  <Icon size={28} className="text-white" />
                </div>
                <h3 className="font-poppins font-semibold text-white text-lg mb-2">
                  {action.title}
                </h3>
                <p className="text-gray-300 text-sm leading-relaxed">{action.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Health Tips */}
      <div className="bg-gradient-to-r from-green-600/20 to-emerald-600/20 rounded-2xl p-6 border border-green-500/20 backdrop-blur-sm shadow-lg">
        <h2 className="font-poppins font-semibold text-xl text-white mb-5 flex items-center gap-2">
          <Lightbulb size={24} className="text-yellow-400" />
          Daily Health Tips
        </h2>
        <ul className="space-y-3">
          {healthTips.map((tip, index) => (
            <li key={index} className="flex items-start gap-3 text-gray-200">
              <CheckCircle size={20} className="text-green-400 mt-0.5 flex-shrink-0" />
              <span className="leading-relaxed">{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default DashboardHome;
