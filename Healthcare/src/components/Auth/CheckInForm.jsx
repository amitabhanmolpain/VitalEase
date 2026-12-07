import { useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import {
  ASSESSMENT_QUESTIONS,
  evaluateAssessment,
  saveAssessmentResults,
} from "../../utils/assessmentUtils";

/**
 * Post-login mental health check-in form matching the warm retro pixel design.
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
      // Results are already stored locally even if backend call fails
    } finally {
      setSubmitting(false);
      onComplete?.(results);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF0D1] flex flex-col justify-between p-4 sm:p-8">
      {/* Top Bar */}
      <div className="w-full max-w-4xl mx-auto flex items-center justify-between gap-4">
        <div className="bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md px-4 py-2 font-pixel-title text-xs sm:text-[13px] text-[#14120F]">
          VitalEase
        </div>

        <button
          type="button"
          onClick={onSkip}
          disabled={submitting}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] transition disabled:opacity-50"
        >
          <span>Skip to Dashboard</span>
          <ChevronRight size={15} />
        </button>
      </div>

      {/* Main Check-in Card */}
      <div className="w-full max-w-2xl mx-auto my-8">
        <div className="text-center mb-6">
          <h1 className="font-pixel-title text-lg sm:text-2xl leading-[1.45] text-[#14120F] mb-2">
            How have you been lately?
          </h1>
          <p className="font-retro-mono text-xs sm:text-sm text-[#2F2A22]">
            {user?.name ? `Welcome, ${user.name}. ` : ""}
            Take a quiet moment to check in before entering your dashboard.
          </p>
        </div>

        <div className="bg-white border-[3px] border-[#14120F] shadow-[7px_7px_0_#14120F] rounded-xl p-6 sm:p-8">
          {/* Progress */}
          <div className="mb-7">
            <div className="flex items-center justify-between mb-2.5 font-retro-mono text-xs font-bold text-[#14120F]">
              <span>
                Question {currentQuestion + 1} of {total}
              </span>
              <span className="px-2.5 py-0.5 bg-[#FDF5DC] border border-[#14120F] rounded">
                {progressPct}%
              </span>
            </div>
            <div className="w-full bg-[#FDF6DE] border-2 border-[#14120F] rounded-full h-3.5 overflow-hidden">
              <div
                className="bg-[#F5B700] h-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Question */}
          <div className="text-center">
            <div className="w-16 h-16 rounded-xl bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] flex items-center justify-center mx-auto mb-5">
              <Icon size={28} className="text-[#14120F]" />
            </div>

            <h2 className="font-pixel-title text-sm sm:text-base leading-relaxed text-[#14120F] mb-7">
              {question.question}
            </h2>

            <div className="grid grid-cols-1 gap-3">
              {question.options.map((option) => {
                const isSelected = answers[currentQuestion] === option;
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSelectOption(option)}
                    className={`p-4 rounded-lg border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] font-retro-mono font-bold text-xs sm:text-sm text-[#14120F] transition disabled:opacity-60 ${
                      isSelected
                        ? "bg-[#F5B700]"
                        : "bg-[#FDF6DE] hover:bg-[#F5B700]"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step Footer */}
          <div className="mt-7 pt-5 border-t-2 border-[#14120F]/15 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={currentQuestion === 0 || submitting}
              onClick={() => setCurrentQuestion((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft size={14} />
              <span>Previous</span>
            </button>

            <span className="font-retro-mono text-[11px] text-[#453D32]">
              {submitting ? "Saving your check-in..." : "Tap an option to continue"}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Note */}
      <p className="text-center font-retro-mono text-[11px] text-[#453D32] max-w-xl mx-auto">
        VitalEase offers emotional support and self-help tools. It is not a substitute for professional care. In a crisis, call Tele-MANAS at 14416.
      </p>
    </div>
  );
};

export default CheckInForm;
