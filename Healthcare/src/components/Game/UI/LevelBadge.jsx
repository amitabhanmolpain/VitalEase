import { Crown } from 'lucide-react';

const LevelBadge = ({ level }) => {
  return (
    <div className="inline-flex flex-col items-center justify-center px-5 py-3 bg-[#6847FF] border-[3px] border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl text-white">
      <Crown size={20} strokeWidth={2.25} className="mb-1 text-[#F9C82E]" />
      <span className="font-pixel-title text-xs">Lvl {level}</span>
    </div>
  );
};

export default LevelBadge;
