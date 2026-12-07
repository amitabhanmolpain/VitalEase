import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Lightbulb, Sparkles, ArrowRight } from 'lucide-react';

const FeedbackPopup = ({ result, onNext }) => {
  if (!result) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/65 flex items-center justify-center z-50 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className={`max-w-2xl w-full rounded-xl p-6 sm:p-8 border-[3px] border-[#14120F] shadow-[8px_8px_0_#14120F] text-[#14120F] ${
            result.isCorrect ? 'bg-[#F5B700]' : 'bg-[#FF7466]'
          }`}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
        >
          {/* Icon & Title */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-xl bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] flex items-center justify-center mx-auto mb-4">
              {result.isCorrect ? (
                <CheckCircle size={32} className="text-[#14120F]" />
              ) : (
                <XCircle size={32} className="text-[#14120F]" />
              )}
            </div>

            <h2 className="font-pixel-title text-xl sm:text-2xl text-[#14120F] mb-2">
              {result.isCorrect ? 'VICTORY!' : 'Not Quite...'}
            </h2>

            <p className="font-retro-mono font-bold text-xs sm:text-sm text-[#242019]">
              {result.isCorrect
                ? 'You softened the negative thought!'
                : "You're still learning—let's look at a steadier response."}
            </p>
          </div>

          {/* XP Gained */}
          {result.isCorrect && (
            <div className="bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg p-4 mb-5 text-center">
              <div className="flex items-center justify-center gap-2.5">
                <Sparkles size={18} className="text-[#14120F]" />
                <span className="font-pixel-title text-sm text-[#14120F]">+20 XP</span>
                <Sparkles size={18} className="text-[#14120F]" />
              </div>
              {result.streak && result.streak > 1 && (
                <p className="font-retro-mono font-bold text-xs text-[#9c6300] mt-2">
                  {result.streak} Win Streak!
                </p>
              )}
            </div>
          )}

          {/* Feedback Explanation */}
          <div className="bg-[#FDF5DC] border-2 border-[#14120F] rounded-xl p-5 mb-6">
            <div className="flex items-start gap-3">
              <Lightbulb size={20} className="text-[#14120F] flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-retro-mono font-bold text-sm text-[#14120F] mb-2">
                  {result.isCorrect ? 'Why This Works:' : 'A More Grounded Response:'}
                </h3>
                {!result.isCorrect && (
                  <p className="font-retro-mono font-bold text-xs sm:text-sm text-[#14120F] mb-3 italic border-l-4 border-[#14120F] pl-3">
                    &ldquo;{result.correctAnswer}&rdquo;
                  </p>
                )}
                <p className="font-retro-mono text-xs sm:text-sm leading-relaxed text-[#242019]">
                  {result.feedback}
                </p>
              </div>
            </div>
          </div>

          {/* Next Button */}
          <button
            type="button"
            onClick={onNext}
            className="w-full py-4 bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-lg font-retro-mono font-bold text-sm text-[#14120F] flex items-center justify-center gap-2 transition"
          >
            <span>{result.isCorrect ? 'Next Battle' : 'Try Next Scenario'}</span>
            <ArrowRight size={18} />
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default FeedbackPopup;
