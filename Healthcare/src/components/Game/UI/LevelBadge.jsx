import { Crown } from 'lucide-react';

const LevelBadge = ({ level }) => {
  return (
    <div className="inline-flex flex-col items-center justify-center px-5 py-3 bg-[#F5B700] border-[3px] border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl text-[#14120F]">
      <Crown size={20} strokeWidth={2.25} className="mb-1" />
      <span className="font-pixel-title text-xs">Lvl {level}</span>
    </div>
  );
};

export default LevelBadge;
