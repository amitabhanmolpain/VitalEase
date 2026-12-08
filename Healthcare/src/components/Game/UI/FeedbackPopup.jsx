import { CheckCircle, XCircle, Lightbulb, Sparkles, ArrowRight } from 'lucide-react';

const FeedbackPopup = ({ result, onNext }) => {
  if (!result) return null;

  return (
    <div className="fixed inset-0 bg-[#131126]/65 flex items-center justify-center z-50 p-4">
      <div
        className={`max-w-2xl w-full rounded-2xl p-6 sm:p-8 border-[3px] border-[#131126] shadow-[8px_8px_0_#131126] text-[#131126] ${
          result.isCorrect ? 'bg-[#6BE8B9]' : 'bg-[#FDD0DC]'
        }`}
      >
        {/* Icon & Title */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-xl bg-white border-2 border-[#131126] shadow-[3px_3px_0_#131126] flex items-center justify-center mx-auto mb-4">
            {result.isCorrect ? (
              <CheckCircle size={32} className="text-[#131126]" />
            ) : (
              <XCircle size={32} className="text-[#131126]" />
            )}
          </div>

          <h2 className="font-pixel-title text-xl sm:text-2xl text-[#131126] mb-2">
            {result.isCorrect ? 'VICTORY!' : 'Not Quite...'}
          </h2>

          <p className="font-retro-mono font-bold text-xs sm:text-sm text-[#24213A]">
            {result.isCorrect
              ? 'You softened the negative thought!'
              : "You're still learning—let's look at a steadier response."}
          </p>
        </div>

        {/* XP Gained */}
        {result.isCorrect && (
          <div className="bg-white border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-xl p-4 mb-5 text-center">
            <div className="flex items-center justify-center gap-2.5">
              <Sparkles size={18} className="text-[#6847FF]" />
              <span className="font-pixel-title text-sm text-[#131126]">+20 XP</span>
              <Sparkles size={18} className="text-[#6847FF]" />
            </div>
            {result.streak && result.streak > 1 && (
              <p className="font-retro-mono font-bold text-xs text-[#6847FF] mt-2">
                {result.streak} Win Streak!
              </p>
            )}
          </div>
        )}

        {/* Feedback Explanation */}
        <div className="bg-white border-2 border-[#131126] rounded-xl p-5 mb-6">
          <div className="flex items-start gap-3">
            <Lightbulb size={20} className="text-[#6847FF] flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-retro-mono font-bold text-sm text-[#131126] mb-2">
                {result.isCorrect ? 'Why This Works:' : 'A More Grounded Response:'}
              </h3>
              {!result.isCorrect && (
                <p className="font-retro-mono font-bold text-xs sm:text-sm text-[#131126] mb-3 italic border-l-4 border-[#6847FF] pl-3">
                  &ldquo;{result.correctAnswer}&rdquo;
                </p>
              )}
              <p className="font-retro-mono text-xs sm:text-sm leading-relaxed text-[#24213A]">
                {result.feedback}
              </p>
            </div>
          </div>
        </div>

        {/* Next Button */}
        <button
          type="button"
          onClick={onNext}
          className="w-full py-4 bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl font-retro-mono font-bold text-sm text-white flex items-center justify-center gap-2 transition"
        >
          <span>{result.isCorrect ? 'Next Battle' : 'Try Next Scenario'}</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
};

export default FeedbackPopup;
