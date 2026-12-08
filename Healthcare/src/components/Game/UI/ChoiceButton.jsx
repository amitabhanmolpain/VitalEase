import { Sword } from 'lucide-react';

const ChoiceButton = ({ option, index, onClick, disabled }) => {
  const letters = ['A', 'B', 'C', 'D'];
  const badgeColors = ['bg-[#D5C7FF]', 'bg-[#BCE0FD]', 'bg-[#6BE8B9]', 'bg-[#FDD0DC]'];

  const handleClick = () => {
    if (!disabled) {
      import('../../EmotionQuest/soundManager').then(module => {
        module.default.playClick();
      });
      onClick(option);
    }
  };

  const handleHover = () => {
    if (!disabled) {
      import('../../EmotionQuest/soundManager').then(module => {
        module.default.playHover();
      });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseEnter={handleHover}
      disabled={disabled}
      className="w-full text-left p-4 sm:p-5 rounded-xl bg-[#F4FAF7] hover:bg-[#D5C7FF] border-2 border-[#131126] shadow-[4px_4px_0_#131126] text-[#131126] transition-all group disabled:opacity-50 disabled:cursor-not-allowed active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#131126]"
    >
      <div className="flex items-center gap-4">
        {/* Letter Badge */}
        <div className={`w-10 h-10 rounded-lg ${badgeColors[index % badgeColors.length]} group-hover:bg-white border-2 border-[#131126] flex items-center justify-center flex-shrink-0 font-pixel-title text-xs text-[#131126]`}>
          {letters[index]}
        </div>

        {/* Option Text */}
        <div className="flex-1">
          <p className="font-retro-mono font-bold text-xs sm:text-sm leading-relaxed text-[#131126]">
            {option.text}
          </p>
        </div>

        {/* Weapon Icon */}
        <div className="opacity-45 group-hover:opacity-100 transition-opacity shrink-0">
          <Sword size={20} className="text-[#131126]" />
        </div>
      </div>
    </button>
  );
};

export default ChoiceButton;
