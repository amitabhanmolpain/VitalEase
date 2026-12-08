import { useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import {
  ASSESSMENT_QUESTIONS,
  evaluateAssessment,
  saveAssessmentResults,
} from "../../utils/assessmentUtils";

const OPTION_PASTELS = [
  "bg-[#FDD0DC] hover:bg-[#fcbecf]",
  "bg-[#FFC19E] hover:bg-[#ffb287]",
  "bg-[#BCE0FD] hover:bg-[#a9d6fc]",
  "bg-[#D5C7FF] hover:bg-[#c6b3ff]",
  "bg-[#6BE8B9] hover:bg-[#57dca9]",
];

/**
 * Post-login mental health check-in form matching the retro pixel-pastel theme.
 */
const CheckInForm = ({ user, onComplete, onSkip }) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const total = ASSESSMENT_QUESTIONS.length;
  const question = ASSESSMENT_QUESTIONS[currentQuestion];
  const progressPct = Math.round(((currentQuestion + 1) / total) * 100);
  const Icon = question.icon;

  const handleSelectOption = async (option) => {
    if (submitting) return;
    const updatedAnswers = { ...answers, [currentQuestion]: option };
    setAnswers(updatedAnswers);

    if (currentQuestion < total - 1) {
      setTimeout(() => {
        setCurrentQuestion((prev) => prev + 1);
      }, 220);
      return;
    }

    setSubmitting(true);
    const results = evaluateAssessment(updatedAnswers);
    try {
      await saveAssessmentResults(updatedAnswers, results);
    } catch {
      // Results are stored locally even if backend call fails
    } finally {
      setSubmitting(false);
      onComplete?.(results);
    }
  };

  return (
    <div className="min-h-screen bg-[#E2F4EC] flex flex-col justify-between p-4 sm:p-8">
      {/* Top Bar */}
      <div className="w-full max-w-4xl mx-auto flex items-center justify-between gap-4">
        <div className="bg-white border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-md px-4 py-2 font-pixel-title text-xs sm:text-[13px] text-[#131126]">
          VitalEase
        </div>

        <button
          type="button"
          onClick={onSkip}
          disabled={submitting}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-[#F3FAF7] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-md font-retro-mono font-bold text-xs text-[#131126] transition disabled:opacity-50"
        >
          <span>Skip to Dashboard</span>
          <ChevronRight size={15} />
        </button>
      </div>

      {/* Main Check-in Card */}
      <div className="w-full max-w-2xl mx-auto my-8">
        <div className="text-center mb-6">
          <h1 className="font-pixel-title text-lg sm:text-2xl leading-[1.45] text-[#131126] mb-2">
            How have you been lately?
          </h1>
          <p className="font-retro-mono text-xs sm:text-sm text-[#24213A]">
            {user?.name ? `Welcome, ${user.name}. ` : ""}
            Take a quiet moment to check in before entering your dashboard.
          </p>
        </div>

        <div className="bg-white border-[3px] border-[#131126] shadow-[7px_7px_0_#131126] rounded-xl p-6 sm:p-8">
          {/* Progress */}
          <div className="mb-7">
            <div className="flex items-center justify-between mb-2.5 font-retro-mono text-xs font-bold text-[#131126]">
              <span>
                Question {currentQuestion + 1} of {total}
              </span>
              <span className="px-2.5 py-0.5 bg-[#D5C7FF] border border-[#131126] rounded">
                {progressPct}%
              </span>
            </div>
            <div className="w-full bg-[#EFF4FA] border-2 border-[#131126] rounded-full h-3.5 overflow-hidden">
              <div
                className="bg-[#6847FF] h-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Question */}
          <div className="text-center">
            <div className="w-16 h-16 rounded-xl bg-[#D5C7FF] border-2 border-[#131126] shadow-[3px_3px_0_#131126] flex items-center justify-center mx-auto mb-5">
              <Icon size={28} className="text-[#131126]" />
            </div>

            <h2 className="font-pixel-title text-sm sm:text-base leading-relaxed text-[#131126] mb-7">
              {question.question}
            </h2>

            <div className="grid grid-cols-1 gap-3">
              {question.options.map((option, idx) => {
                const isSelected = answers[currentQuestion] === option;
                const pastel =
                  question.options.length === 2
                    ? idx === 0
                      ? "bg-[#6BE8B9] hover:bg-[#57dca9]"
                      : "bg-[#BCE0FD] hover:bg-[#a9d6fc]"
                    : OPTION_PASTELS[idx % OPTION_PASTELS.length];
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSelectOption(option)}
                    className={`p-4 rounded-lg border-2 border-[#131126] font-retro-mono font-bold text-xs sm:text-sm transition disabled:opacity-60 ${
                      isSelected
                        ? "bg-[#6847FF] text-white shadow-[4px_4px_0_#131126]"
                        : `${pastel} text-[#131126] shadow-[3px_3px_0_#131126]`
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step Footer */}
          <div className="mt-7 pt-5 border-t-2 border-[#131126]/10 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={currentQuestion === 0 || submitting}
              onClick={() => setCurrentQuestion((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-[#F3FAF7] border-2 border-[#131126] shadow-[2px_2px_0_#131126] rounded-md font-retro-mono font-bold text-xs text-[#131126] transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft size={14} />
              <span>Previous</span>
            </button>

            <span className="font-retro-mono text-[11px] text-[#383452]">
              {submitting ? "Saving your check-in..." : "Tap an option to continue"}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Note */}
      <p className="text-center font-retro-mono text-[11px] text-[#383452] max-w-xl mx-auto">
        VitalEase offers emotional support and self-help tools. It is not a substitute for professional care. In a crisis, call Tele-MANAS at 14416.
      </p>
    </div>
  );
};

export default CheckInForm;
