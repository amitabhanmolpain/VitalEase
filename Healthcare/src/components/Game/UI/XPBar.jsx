const XPBar = ({ xp, level }) => {
  const xpForCurrentLevel = (level - 1) * 100;
  const xpForNextLevel = level * 100;
  const currentLevelXP = Math.max(0, xp - xpForCurrentLevel);
  const xpNeeded = xpForNextLevel - xpForCurrentLevel;
  const percentage = Math.min(100, Math.max(0, (currentLevelXP / xpNeeded) * 100));

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-2 font-retro-mono">
        <span className="text-xs font-bold text-[#131126]">
          XP: {currentLevelXP} / {xpNeeded}
        </span>
        <span className="text-[11px] text-[#383452] font-bold">
          {Math.max(0, xpNeeded - currentLevelXP)} to next level
        </span>
      </div>
      <div className="w-full h-5 bg-[#E2F4EC] rounded-full overflow-hidden border-2 border-[#131126]">
        <div
          className="h-full bg-[#6BE8B9] transition-all duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};

export default XPBar;
