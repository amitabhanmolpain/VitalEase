import { motion } from 'framer-motion';
import { Sword } from 'lucide-react';

const ChoiceButton = ({ option, index, onClick, disabled }) => {
  const letters = ['A', 'B', 'C', 'D'];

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
    <motion.button
      type="button"
      onClick={handleClick}
      onMouseEnter={handleHover}
      disabled={disabled}
      className="w-full text-left p-4 sm:p-5 rounded-xl bg-white hover:bg-[#F5B700] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] text-[#14120F] transition-colors group disabled:opacity-50 disabled:cursor-not-allowed"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.08 }}
      whileTap={{ scale: disabled ? 1 : 0.99 }}
    >
      <div className="flex items-center gap-4">
        {/* Letter Badge */}
        <div className="w-10 h-10 rounded-md bg-[#FDF5DC] group-hover:bg-white border-2 border-[#14120F] flex items-center justify-center flex-shrink-0 font-pixel-title text-xs text-[#14120F]">
          {letters[index]}
        </div>

        {/* Option Text */}
        <div className="flex-1">
          <p className="font-retro-mono font-bold text-xs sm:text-sm leading-relaxed text-[#14120F]">
            {option.text}
          </p>
        </div>

        {/* Weapon Icon */}
        <div className="opacity-40 group-hover:opacity-100 transition-opacity shrink-0">
          <Sword size={20} className="text-[#14120F]" />
        </div>
      </div>
    </motion.button>
  );
};

export default ChoiceButton;
