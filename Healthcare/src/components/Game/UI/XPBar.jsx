import { motion } from 'framer-motion';

const XPBar = ({ xp, level }) => {
  const xpForCurrentLevel = (level - 1) * 100;
  const xpForNextLevel = level * 100;
  const currentLevelXP = Math.max(0, xp - xpForCurrentLevel);
  const xpNeeded = xpForNextLevel - xpForCurrentLevel;
  const percentage = Math.min(100, Math.max(0, (currentLevelXP / xpNeeded) * 100));

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-2 font-retro-mono">
        <span className="text-xs font-bold text-[#14120F]">
          XP: {currentLevelXP} / {xpNeeded}
        </span>
        <span className="text-[11px] text-[#453D32] font-bold">
          {Math.max(0, xpNeeded - currentLevelXP)} to next level
        </span>
      </div>
      <div className="w-full h-5 bg-[#FDF6DE] rounded-full overflow-hidden border-2 border-[#14120F]">
        <motion.div
          className="h-full bg-[#F5B700]"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
    </div>
  );
};

export default XPBar;
