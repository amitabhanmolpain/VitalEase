import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from 'react-hot-toast';
import {
  Heart,
  Brain,
  MessageCircle,
  Send,
  Lightbulb,
  CheckCircle,
  ArrowRight,
  Calendar,
  Phone,
  Video,
  Swords,
  Trophy,
  Zap,
  Award,
  Gamepad2,
  Target,
  TreePine
} from "lucide-react";
import { assessmentAPI } from '../../services/assessmentApi';
import { statsAPI } from "../../services/statsApi";
import {
  ASSESSMENT_QUESTIONS,
  evaluateAssessment,
  saveAssessmentResults,
} from "../../utils/assessmentUtils";

const MentalHealthSection = ({ defaultTab = "assessment" }) => {
  const [hasCompletedAssessment, setHasCompletedAssessment] = useState(() => {
    return localStorage.getItem('mentalHealthAssessmentCompleted') === 'true';
  });
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [assessmentResults, setAssessmentResults] = useState(() => {
    const saved = localStorage.getItem('mentalHealthAssessmentResults');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState(() => {
    if (defaultTab !== "assessment") return defaultTab;
    return hasCompletedAssessment ? "results" : "assessment";
  });

  const [lastTabClick, setLastTabClick] = useState(0);
  const DEBOUNCE_TAB_MS = 200;
  const handleTabClick = (id) => {
    const now = Date.now();
    if (now - lastTabClick < DEBOUNCE_TAB_MS) return;
    setLastTabClick(now);
    setActiveTab(id);
  };

  const [journalEntry, setJournalEntry] = useState("");
  const navigate = useNavigate();
  const assessmentQuestions = ASSESSMENT_QUESTIONS;

  useEffect(() => {
    fetchBackendAssessments();
  }, []);

  const fetchBackendAssessments = async () => {
    try {
      await assessmentAPI.getAssessments();
    } catch {
      // Quietly ignore if offline
    }
  };

  const handleAnswerSelect = (answer) => {
    const newAnswers = { ...answers, [currentQuestion]: answer };
    setAnswers(newAnswers);

    if (currentQuestion < assessmentQuestions.length - 1) {
      setTimeout(() => setCurrentQuestion(currentQuestion + 1), 300);
    } else {
      calculateResults(newAnswers);
    }
  };

  const calculateResults = (finalAnswers) => {
    const results = evaluateAssessment(finalAnswers);

    setAssessmentResults(results);
    setHasCompletedAssessment(true);
    setActiveTab("results");
    toast.success('Assessment completed successfully');

    submitAssessmentToBackend(finalAnswers, results);
  };

  const submitAssessmentToBackend = async (finalAnswers, results) => {
    try {
      await saveAssessmentResults(finalAnswers, results);
      fetchBackendAssessments();
    } catch {
      toast.error('Failed to save assessment');
    }
  };

  const resetAssessment = () => {
    setCurrentQuestion(0);
    setAnswers({});
    setAssessmentResults(null);
    setHasCompletedAssessment(false);
    setActiveTab("assessment");
    localStorage.removeItem('mentalHealthAssessmentCompleted');
    localStorage.removeItem('mentalHealthAssessmentResults');
  };

  const handleJournalSave = () => {
    if (journalEntry.trim()) {
      toast.success('Journal entry saved');
      setTimeout(() => {
        setJournalEntry("");
      }, 1000);
    }
  };

  const selfCareActivities = [
    { id: 1, title: "5-Minute Breathing", icon: Brain, duration: "5 min", description: "Deep breathing exercises", bg: "bg-[#6BE8B9]" },
    { id: 2, title: "Guided Meditation", icon: Heart, duration: "10 min", description: "Calm your mind", bg: "bg-[#D5C7FF]" },
    { id: 3, title: "Gratitude Exercise", icon: CheckCircle, duration: "5 min", description: "Count your blessings", bg: "bg-[#BCE0FD]" },
    { id: 4, title: "Body Scan Relaxation", icon: Brain, duration: "15 min", description: "Full body awareness", bg: "bg-[#FDD0DC]" },
  ];

  const journalPrompts = [
    "What are three things you're grateful for today?",
    "Describe a challenge you overcame recently",
    "What does self-care mean to you?",
    "Write a letter of compassion to yourself"
  ];

  const supportResources = [
    {
      id: 1,
      title: "Tele-MANAS (India 24/7)",
      description: "Free, confidential national mental health helpline",
      contact: "Call 14416",
      icon: Phone,
      cardBg: "bg-[#FF85A6]",
    },
    {
      id: 2,
      title: "Text Support (US/Intl)",
      description: "Text HOME to 741741 for crisis support",
      contact: "741741",
      icon: MessageCircle,
      cardBg: "bg-[#BCE0FD]",
    },
    {
      id: 3,
      title: "Trusted Care & Emergency",
      description: "Reach out to local emergency or a trusted person",
      contact: "Available 24/7",
      icon: Video,
      cardBg: "bg-[#D5C7FF]",
    },
  ];

  const resultBannerClass =
    assessmentResults?.color === 'green' ? 'bg-[#6BE8B9]' :
    assessmentResults?.color === 'blue' ? 'bg-[#BCE0FD]' :
    assessmentResults?.color === 'yellow' ? 'bg-[#F9C82E]' :
    'bg-[#FDD0DC]';

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header Banner — hidden on the dedicated Mental Health Games page */}
      {activeTab !== "games" && (
        <div className="bg-[#BCE0FD] border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-3.5 mb-2.5">
            <span className="w-11 h-11 rounded-lg bg-[#FF85A6] border-2 border-[#131126] shadow-[2px_2px_0_#131126] flex items-center justify-center shrink-0">
              <Heart size={22} className="text-[#131126]" strokeWidth={2.25} />
            </span>
            <h1 className="font-pixel-title text-[18px] sm:text-[24px] leading-[1.4] text-[#131126]">
              Mental Health &amp; Wellness
            </h1>
          </div>
          <p className="font-retro-mono text-xs sm:text-[14px] text-[#1D283A] leading-relaxed">
            You&apos;re not alone. Go at your own pace in a quiet, supportive space.
          </p>
        </div>
      )}

      {/* Sub-Tabs — only inside the Mental Health section */}
      {activeTab !== "games" && activeTab !== "leaderboard" && (
        <div className="flex flex-wrap gap-3">
          {[
            hasCompletedAssessment
              ? { id: "results", label: "Your Results", icon: Lightbulb }
              : { id: "assessment", label: "Check-In", icon: Lightbulb },
            { id: "support", label: "Support Resources", icon: Heart },
            { id: "self-care", label: "Self-Care", icon: Brain },
            { id: "journal", label: "Journal", icon: MessageCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 border-[#131126] font-retro-mono text-xs transition ${
                  isActive
                    ? "bg-[#6847FF] font-bold text-white shadow-[3px_3px_0_#131126]"
                    : "bg-white text-[#131126] shadow-[2px_2px_0_#131126] hover:bg-[#F3FAF7]"
                }`}
              >
                <Icon size={16} strokeWidth={2.25} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Assessment Section */}
      {!hasCompletedAssessment && activeTab === "assessment" && activeTab !== "leaderboard" && (
        <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
          <div className="max-w-2xl mx-auto">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3 font-retro-mono text-xs font-bold text-[#131126]">
                <span>Question {currentQuestion + 1} of {assessmentQuestions.length}</span>
                <span className="px-2.5 py-0.5 bg-[#D5C7FF] border border-[#131126] rounded">
                  {Math.round(((currentQuestion + 1) / assessmentQuestions.length) * 100)}%
                </span>
              </div>
              <div className="w-full bg-[#EFF4FA] border-2 border-[#131126] rounded-full h-3.5 overflow-hidden">
                <div
                  className="bg-[#6847FF] h-full transition-all duration-300"
                  style={{ width: `${((currentQuestion + 1) / assessmentQuestions.length) * 100}%` }}
                />
              </div>
            </div>

            {assessmentQuestions[currentQuestion] && (
              <div className="text-center">
                <div className="w-16 h-16 rounded-xl bg-[#D5C7FF] border-2 border-[#131126] shadow-[3px_3px_0_#131126] flex items-center justify-center mx-auto mb-6">
                  {(() => {
                    const Icon = assessmentQuestions[currentQuestion].icon;
                    return <Icon size={28} className="text-[#131126]" />;
                  })()}
                </div>
                <h3 className="font-pixel-title text-sm sm:text-base leading-relaxed text-[#131126] mb-8">
                  {assessmentQuestions[currentQuestion].question}
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {assessmentQuestions[currentQuestion].options.map((option, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAnswerSelect(option)}
                      className="p-4 rounded-lg bg-[#E2F4EC] hover:bg-[#6847FF] hover:text-white border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs sm:text-sm text-[#131126] transition"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Results Section */}
      {activeTab === "results" && assessmentResults && (
        <div className="space-y-6">
          <div className={`${resultBannerClass} border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8`}>
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-lg bg-white border-2 border-[#131126] shadow-[3px_3px_0_#131126] flex items-center justify-center shrink-0">
                <Lightbulb size={26} className="text-[#131126]" />
              </div>
              <div>
                <h2 className="font-pixel-title text-base sm:text-xl leading-snug text-[#131126]">
                  {assessmentResults.level}
                </h2>
                <p className="font-retro-mono text-xs text-[#24213A] mt-1">Based on your check-in</p>
              </div>
            </div>

            <div className="bg-white border-2 border-[#131126] rounded-lg p-5 space-y-3 mt-4">
              <h3 className="font-retro-mono font-bold text-sm text-[#131126] mb-2">
                Personalized Recommendations:
              </h3>
              {assessmentResults.recommendations.map((rec, idx) => (
                <div key={idx} className="flex items-start gap-3 font-retro-mono text-xs sm:text-[13px] text-[#24213A]">
                  <span className="w-5 h-5 rounded bg-[#6BE8B9] border border-[#131126] flex items-center justify-center mt-0.5 shrink-0">
                    <CheckCircle size={13} className="text-[#131126]" strokeWidth={2.5} />
                  </span>
                  <span className="leading-relaxed">{rec}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={resetAssessment}
              className="mt-6 px-5 py-2.5 rounded-md bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-white transition"
            >
              Retake Assessment
            </button>
          </div>

          {/* Crisis Support */}
          {assessmentResults.color === 'red' && (
            <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6">
              <h3 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-4 flex items-center gap-2.5">
                <Phone size={20} className="text-[#D6336C]" />
                <span>Immediate Support Available</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {supportResources.map((resource) => {
                  const Icon = resource.icon;
                  return (
                    <div
                      key={resource.id}
                      className={`${resource.cardBg} border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-lg p-5 text-[#131126]`}
                    >
                      <Icon size={24} className="mb-2" />
                      <h4 className="font-retro-mono font-bold text-sm">{resource.title}</h4>
                      <p className="font-retro-mono text-xs text-[#24213A] my-2">{resource.description}</p>
                      <p className="font-pixel-title text-xs mt-2">{resource.contact}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Games Section */}
      {activeTab === "games" && (
        <div className="space-y-6">
          <div className="bg-[#D5C7FF] border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-xl p-6 sm:p-8">
            <div className="flex items-center gap-3.5 mb-2.5">
              <span className="w-11 h-11 rounded-lg bg-[#6BE8B9] border-2 border-[#131126] shadow-[2px_2px_0_#131126] flex items-center justify-center shrink-0">
                <Gamepad2 size={22} className="text-[#131126]" strokeWidth={2.25} />
              </span>
              <h1 className="font-pixel-title text-[18px] sm:text-[24px] leading-[1.4] text-[#131126]">
                Mental Health Games
              </h1>
            </div>
            <p className="font-retro-mono text-xs sm:text-[14px] text-[#24213A] leading-relaxed">
              Build calm, reframe heavy thoughts, and track small daily wins at your own pace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Sanctuary Suites Card */}
            <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="w-full aspect-square bg-[#131126] border-b-[3px] border-[#131126] overflow-hidden">
                  <img
                    src="/santuary suites image.png"
                    alt="Sanctuary Suites"
                    className="w-full h-full object-contain block"
                  />
                </div>
                <div className="p-5">
                  <span className="inline-block px-2.5 py-0.5 rounded bg-[#D5C7FF] border border-[#131126] font-retro-mono font-bold text-[10px] text-[#131126] mb-2">
                    Guided Palace
                  </span>
                  <h3 className="font-pixel-title text-sm text-[#131126] mb-2">Sanctuary Suites</h3>
                  <p className="font-retro-mono font-bold text-xs text-[#6847FF] mb-2">
                    Every room holds a different struggle.
                  </p>
                  <p className="font-retro-mono text-xs leading-relaxed text-[#24213A]">
                    Step into a quiet palace built from your own mind. Walk in, talk it through, and leave a little lighter at your own pace.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => navigate('/games/reframe')}
                  className="w-full py-3 bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg font-retro-mono font-bold text-xs text-white flex items-center justify-center gap-2 transition"
                >
                  <Brain size={18} />
                  <span>Start Game</span>
                </button>
              </div>
            </div>

            {/* Clarity Strike Card */}
            <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="w-full aspect-square bg-[#131126] border-b-[3px] border-[#131126] overflow-hidden">
                  <img
                    src="/clarity strike image.png"
                    alt="Clarity Strike"
                    className="w-full h-full object-contain block"
                  />
                </div>
                <div className="p-5">
                  <span className="inline-block px-2.5 py-0.5 rounded bg-[#FDD0DC] border border-[#131126] font-retro-mono font-bold text-[10px] text-[#131126] mb-2">
                    CBT Arena
                  </span>
                  <h3 className="font-pixel-title text-sm text-[#131126] mb-2">Clarity Strike</h3>
                  <p className="font-retro-mono font-bold text-xs text-[#D6336C] mb-2">
                    Push back against unhelpful thoughts.
                  </p>
                  <p className="font-retro-mono text-xs leading-relaxed text-[#24213A]">
                    Face a thought that&apos;s been weighing on you. Choose a balanced response and watch its grip soften.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => navigate('/games/thought-battle')}
                  className="w-full py-3 bg-[#FF85A6] hover:bg-[#f57396] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg font-retro-mono font-bold text-xs text-[#131126] flex items-center justify-center gap-2 transition"
                >
                  <Swords size={18} />
                  <span>Start Game</span>
                </button>
              </div>
            </div>

            {/* The Growing Tree Card */}
            <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="w-full aspect-square bg-[#131126] border-b-[3px] border-[#131126] overflow-hidden">
                  <img
                    src="/growing tree game.png"
                    alt="The Growing Tree"
                    className="w-full h-full object-contain block"
                  />
                </div>
                <div className="p-5">
                  <span className="inline-block px-2.5 py-0.5 rounded bg-[#6BE8B9] border border-[#131126] font-retro-mono font-bold text-[10px] text-[#131126] mb-2">
                    Gentle Steps
                  </span>
                  <h3 className="font-pixel-title text-sm text-[#131126] mb-2">The Growing Tree</h3>
                  <p className="font-retro-mono font-bold text-xs text-[#126B4F] mb-2">
                    Proof you kept going, one small step at a time.
                  </p>
                  <p className="font-retro-mono text-xs leading-relaxed text-[#24213A]">
                    Share what feels heavy, get one tiny step that fits, and watch your tree grow—with zero punishment if you miss a day.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => navigate('/games/growing-tree')}
                  className="w-full py-3 bg-[#6BE8B9] hover:bg-[#57dca9] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg font-retro-mono font-bold text-xs text-[#131126] flex items-center justify-center gap-2 transition"
                >
                  <TreePine size={18} />
                  <span>Start Game</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Support Resources Tab */}
      {activeTab === "support" && (
        <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
          <h3 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-3 flex items-center gap-2.5">
            <Phone size={20} className="text-[#D6336C]" />
            <span>Immediate Support</span>
          </h3>
          <p className="font-retro-mono text-xs sm:text-sm text-[#24213A] mb-6">
            If you&apos;re feeling overwhelmed or having thoughts of self-harm, please reach out to real human support right away:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {supportResources.map((resource) => {
              const Icon = resource.icon;
              return (
                <div
                  key={resource.id}
                  className={`${resource.cardBg} border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5 text-[#131126]`}
                >
                  <Icon size={24} className="mb-3" />
                  <h4 className="font-retro-mono font-bold text-sm">{resource.title}</h4>
                  <p className="font-retro-mono text-xs text-[#24213A] my-2">{resource.description}</p>
                  <p className="font-pixel-title text-xs mt-3">{resource.contact}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Self-Care Tab */}
      {activeTab === "self-care" && (
        <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
          <h3 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-6">
            Self-Care Activities
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {selfCareActivities.map((activity) => {
              const Icon = activity.icon;
              return (
                <button
                  key={activity.id}
                  type="button"
                  className={`p-5 ${activity.bg} border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl text-left transition hover:-translate-y-0.5`}
                >
                  <div className="w-10 h-10 rounded-lg bg-white border-2 border-[#131126] flex items-center justify-center mb-3">
                    <Icon size={20} className="text-[#131126]" />
                  </div>
                  <h4 className="font-retro-mono font-bold text-sm text-[#131126] mb-1">{activity.title}</h4>
                  <p className="font-retro-mono text-xs text-[#24213A] mb-3">{activity.description}</p>
                  <span className="inline-block px-2.5 py-1 bg-white border border-[#131126] rounded font-retro-mono font-bold text-[11px] text-[#131126]">
                    {activity.duration}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Journal Tab */}
      {activeTab === "journal" && (
        <div className="space-y-6">
          <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
            <h3 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-4">
              Today&apos;s Journal Entry
            </h3>
            <textarea
              value={journalEntry}
              onChange={(e) => setJournalEntry(e.target.value)}
              placeholder="How are you feeling? What's on your mind today?"
              className="w-full h-44 px-4 py-3 rounded-lg bg-[#F4FAF7] focus:bg-white border-2 border-[#131126] font-retro-mono text-xs sm:text-sm text-[#131126] placeholder:text-[#696582] focus:outline-none transition resize-none"
            />
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mt-4">
              <p className="font-retro-mono text-xs text-[#383452] flex items-center gap-2">
                <CheckCircle size={15} className="text-[#131126]" />
                <span>Your journal entries stay private to you</span>
              </p>
              <button
                type="button"
                onClick={handleJournalSave}
                disabled={!journalEntry.trim()}
                className="px-5 py-2.5 rounded-md bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-white flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send size={15} />
                <span>Save Entry</span>
              </button>
            </div>
          </div>

          <div className="bg-[#D5C7FF] border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
            <h3 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-4">
              Journal Prompts
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {journalPrompts.map((prompt, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setJournalEntry(prompt + "\n\n")}
                  className="text-left p-4 bg-white hover:bg-[#E2F4EC] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg transition group"
                >
                  <ArrowRight size={16} className="text-[#6847FF] mb-2 group-hover:translate-x-1 transition" />
                  <p className="font-retro-mono text-xs sm:text-[13px] text-[#131126]">{prompt}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard Tab */}
      {activeTab === "leaderboard" && <LeaderboardSection />}
    </div>
  );
};

const LeaderboardSection = () => {
  const [stats, setStats] = useState({});
  const [games, setGames] = useState({});
  const [loading, setLoading] = useState(true);
  const [achievements, setAchievements] = useState([]);
  const [month] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  useEffect(() => {
    (async () => {
      try {
        const data = await statsAPI.getStats();
        setStats(data?.global_stats || {});
        setGames(data?.games || {});
        setAchievements(data?.achievements || []);
      } catch {
        setStats({});
        setGames({});
        setAchievements([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const getDaysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  const today = useMemo(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth(), date: d.getDate() };
  }, []);
  const daysInMonth = getDaysInMonth(month.year, month.month);

  const { activityMap, currentStreak } = useMemo(() => {
    let activityLog = [];
    if (stats && stats.activity_log) {
      activityLog = stats.activity_log;
    } else if (games) {
      Object.values(games).forEach(g => {
        if (g && Array.isArray(g.activity_log)) {
          activityLog = activityLog.concat(g.activity_log);
        }
      });
    }
    const playedSet = new Set(activityLog.map(date => {
      if (typeof date === 'string') return date;
      if (date && date.date) return date.date;
      return '';
    }));

    const map = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(month.year, month.month, d);
      const dateStr = dateObj.toISOString().slice(0, 10);
      map[d] = playedSet.has(dateStr);
    }

    let streakCount = 0;
    const nowDate = new Date();
    for (let i = 0; ; i++) {
      const checkDate = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - i);
      const checkStr = checkDate.toISOString().slice(0, 10);
      if (playedSet.has(checkStr)) {
        streakCount++;
      } else {
        break;
      }
    }
    return { activityMap: map, currentStreak: streakCount };
  }, [daysInMonth, month, stats, games]);

  const calendarDays = useMemo(() => {
    const list = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(month.year, month.month, d);
      list.push({
        date: d,
        dayName: dateObj.toLocaleDateString("en-US", { weekday: "short" }),
        hasActivity: activityMap[d],
        isToday:
          today.year === month.year &&
          today.month === month.month &&
          today.date === d,
      });
    }
    return list;
  }, [month, daysInMonth, activityMap, today]);

  const level = typeof stats.level === "number" ? stats.level : 1;
  const xp = typeof stats.xp === "number" ? stats.xp : 0;
  const victories = typeof stats.victories === "number" ? stats.victories : 0;
  const losses = typeof stats.losses === "number" ? stats.losses : 0;
  const streak = typeof stats.current_streak === "number" ? stats.current_streak : 0;
  const winRate = typeof stats.win_rate === "number" ? stats.win_rate : 0;

  const xpProgress = xp % 100;
  const xpToNextLevel = level * 100 - xp;
  const totalBattles = victories + losses;

  if (loading) {
    return (
      <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-8 font-retro-mono text-sm text-[#131126]">
        Loading leaderboard...
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Combined Level Card */}
      <div className="bg-[#6847FF] border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-xl p-6 sm:p-8 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-[#F9C82E] border-2 border-[#131126] shadow-[3px_3px_0_#131126] flex items-center justify-center shrink-0">
              <Trophy size={28} className="text-[#131126]" />
            </div>
            <div>
              <h2 className="font-pixel-title text-lg sm:text-2xl text-white">
                Combined Level {level}
              </h2>
              <p className="font-retro-mono text-xs text-white/85 mt-1">
                Progress across Sanctuary Suites, Thought Battle &amp; Growing Tree
              </p>
            </div>
          </div>
          <div className="bg-white border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg px-4 py-2.5 text-center sm:text-right text-[#131126]">
            <p className="font-retro-mono text-[11px] text-[#383452]">Total XP</p>
            <p className="font-pixel-title text-base sm:text-lg mt-0.5">{xp}</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between font-retro-mono text-xs font-bold text-white">
            <span>Progress to Level {level + 1}</span>
            <span className="text-[#6BE8B9]">{xpProgress} / 100 XP</span>
          </div>
          <div className="w-full bg-white border-2 border-[#131126] rounded-full h-4 overflow-hidden">
            <div
              className="bg-[#6BE8B9] h-full transition-all duration-500"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
          <p className="font-retro-mono text-[11px] text-white/80">
            {xpToNextLevel} XP needed for next level
          </p>
        </div>
      </div>

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#D5C7FF] border-[3px] border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5">
          <Swords size={22} className="text-[#131126] mb-2" />
          <p className="font-retro-mono text-xs text-[#24213A]">Total Battles</p>
          <p className="font-pixel-title text-xl text-[#131126] mt-1.5">{totalBattles}</p>
        </div>

        <div className="bg-[#6BE8B9] border-[3px] border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5">
          <Trophy size={22} className="text-[#131126] mb-2" />
          <p className="font-retro-mono text-xs text-[#172B25]">Victories</p>
          <p className="font-pixel-title text-xl text-[#131126] mt-1.5">{victories}</p>
        </div>

        <div className="bg-[#BCE0FD] border-[3px] border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5">
          <Zap size={22} className="text-[#131126] mb-2" />
          <p className="font-retro-mono text-xs text-[#1D283A]">Current Streak</p>
          <p className="font-pixel-title text-xl text-[#131126] mt-1.5">{streak}</p>
        </div>

        <div className="bg-[#FDD0DC] border-[3px] border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5">
          <Award size={22} className="text-[#131126] mb-2" />
          <p className="font-retro-mono text-xs text-[#241B2F]">Win Rate</p>
          <p className="font-pixel-title text-xl text-[#131126] mt-1.5">{winRate}%</p>
        </div>
      </div>

      {/* Streak Calendar */}
      <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-[#D5C7FF] border-2 border-[#131126] flex items-center justify-center shrink-0">
              <Calendar size={20} className="text-[#131126]" />
            </span>
            <div>
              <h3 className="font-pixel-title text-sm sm:text-base text-[#131126]">Activity Streak</h3>
              <p className="font-retro-mono text-xs text-[#383452] mt-0.5">
                {new Date(month.year, month.month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>
          <div className="font-retro-mono text-xs font-bold text-[#131126] bg-[#6BE8B9] border-2 border-[#131126] shadow-[2px_2px_0_#131126] rounded-md px-3.5 py-2">
            Current Streak: {currentStreak} days
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2.5">
          {calendarDays.map((day, idx) => (
            <div key={idx} className="relative">
              <div
                className={`aspect-square rounded-lg border-2 border-[#131126] flex flex-col items-center justify-center transition ${
                  day.hasActivity
                    ? day.isToday
                      ? 'bg-[#6847FF] text-white shadow-[2px_2px_0_#131126]'
                      : 'bg-[#6BE8B9] text-[#131126] shadow-[2px_2px_0_#131126]'
                    : day.isToday
                      ? 'bg-[#D5C7FF] text-[#131126] shadow-[2px_2px_0_#131126]'
                      : 'bg-[#F4FAF7] text-[#131126]'
                }`}
              >
                <span className="font-retro-mono text-[10px] opacity-80">
                  {day.dayName.slice(0, 1)}
                </span>
                <span className="font-retro-mono font-bold text-sm">
                  {day.date}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 mt-6 font-retro-mono text-xs text-[#131126]">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-[#6BE8B9] border-2 border-[#131126] rounded" />
            <span>Played</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-[#6847FF] border-2 border-[#131126] rounded" />
            <span>Today</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-[#F4FAF7] border-2 border-[#131126] rounded" />
            <span>Not Played</span>
          </div>
        </div>
      </div>

      {/* Game Levels Scoreboard */}
      <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <Target size={22} className="text-[#6847FF]" />
          <h3 className="font-pixel-title text-sm sm:text-base text-[#131126]">
            Game Levels Scoreboard
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "Sanctuary Suites",
              tag: "Reframing Rooms",
              img: "/santuary suites image.png",
              cardBg: "bg-[#D5C7FF]",
              data: games.reframe || {},
            },
            {
              title: "Thought Battle",
              tag: "Clarity Strike",
              img: "/clarity strike image.png",
              cardBg: "bg-[#FDD0DC]",
              data: games.thoughtbattle || {},
            },
            {
              title: "The Growing Tree",
              tag: "Mindful Growth",
              img: "/growing tree game.png",
              cardBg: "bg-[#6BE8B9]",
              data: games['growing-tree'] || games.growingtree || {},
            },
          ].map((g) => (
            <div
              key={g.title}
              className={`${g.cardBg} border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl overflow-hidden flex flex-col justify-between p-3`}
            >
              <div>
                <div className="w-full h-32 bg-[#131126] border-2 border-[#131126] rounded-lg overflow-hidden">
                  <img src={g.img} alt={g.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-3 text-center">
                  <h4 className="font-pixel-title text-xs text-[#131126] mb-1">{g.title}</h4>
                  <p className="font-retro-mono font-bold text-[11px] uppercase text-[#24213A]">{g.tag}</p>
                </div>
              </div>
              <div className="p-3 bg-white border-2 border-[#131126] rounded-lg grid grid-cols-3 gap-2 text-center font-retro-mono">
                <div>
                  <p className="text-[10px] font-bold text-[#383452]">LEVEL</p>
                  <p className="font-bold text-base text-[#131126]">{g.data.level || 1}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#383452]">XP</p>
                  <p className="font-bold text-base text-[#6847FF]">{g.data.xp || 0}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#383452]">WINS</p>
                  <p className="font-bold text-base text-[#131126]">{g.data.victories || 0}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Achievements */}
      <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <Award size={22} className="text-[#6847FF]" />
          <h3 className="font-pixel-title text-sm sm:text-base text-[#131126]">
            Achievements Unlocked
          </h3>
        </div>

        {achievements.filter(a => a.game === 'global' || a.game === 'thoughtbattle').length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {achievements
              .filter(a => a.game === 'global' || a.game === 'thoughtbattle')
              .map((achievement, idx) => (
                <div
                  key={idx}
                  className="bg-[#E2F4EC] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-xl p-4 text-center"
                >
                  <div className="w-11 h-11 rounded-full bg-[#F9C82E] border-2 border-[#131126] flex items-center justify-center mx-auto mb-2.5">
                    <Trophy size={18} className="text-[#131126]" />
                  </div>
                  <p className="font-retro-mono font-bold text-xs text-[#131126]">{achievement.title}</p>
                  <p className="font-retro-mono text-[11px] text-[#383452] mt-1">
                    {new Date(achievement.earned_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
          </div>
        ) : (
          <div className="text-center py-8 font-retro-mono text-xs text-[#383452]">
            No achievements earned yet. Explore the rooms and games to unlock them!
          </div>
        )}
      </div>

      {/* Global Leaderboard */}
      <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <Trophy size={22} className="text-[#6847FF]" />
          <div>
            <h3 className="font-pixel-title text-sm sm:text-base text-[#131126]">
              Global Player Leaderboard
            </h3>
            <p className="font-retro-mono text-xs text-[#383452] mt-1">
              Top members ranked by Level, XP &amp; Total Victories
            </p>
          </div>
        </div>
        <LeaderboardTable />
      </div>
    </div>
  );
};

const LeaderboardTable = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/game/leaderboard')
      .then(res => res.json())
      .then(data => setLeaderboard(data?.leaderboard || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="font-retro-mono text-xs text-[#383452] py-6 text-center">Loading global rankings...</div>;
  }

  if (leaderboard.length === 0) {
    return <div className="font-retro-mono text-xs text-[#383452] py-6 text-center">No scores recorded yet. Be the first to play!</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse font-retro-mono text-xs text-[#131126]">
        <thead>
          <tr className="border-b-2 border-[#131126] text-[11px] font-bold uppercase text-[#383452]">
            <th className="py-3 px-4">Rank</th>
            <th className="py-3 px-4">Player</th>
            <th className="py-3 px-4 text-center">Level</th>
            <th className="py-3 px-4 text-center">Total XP</th>
            <th className="py-3 px-4 text-center">Wins</th>
            <th className="py-3 px-4 text-center">Thought Battle Stats</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#131126]/10">
          {leaderboard.map((entry, index) => {
            const tb = entry.thoughtbattle || {};
            return (
              <tr key={entry.user_id || index} className="hover:bg-[#F4FAF7] transition">
                <td className="py-3.5 px-4 font-pixel-title text-xs">
                  #{index + 1}
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-[#6847FF] border-2 border-[#131126] flex items-center justify-center font-pixel-title text-xs text-white">
                      {entry.name ? entry.name.charAt(0).toUpperCase() : 'P'}
                    </div>
                    <p className="font-bold text-xs text-[#131126]">
                      {entry.name || 'Anonymous Member'}
                    </p>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-center">
                  <span className="px-2.5 py-1 bg-[#D5C7FF] border border-[#131126] font-bold rounded text-[11px]">
                    Lvl {entry.level || 1}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-center font-bold text-[#6847FF]">
                  {entry.xp || 0} XP
                </td>
                <td className="py-3.5 px-4 text-center font-bold">
                  {entry.total_score || 0}
                </td>
                <td className="py-3.5 px-4 text-center">
                  <div className="inline-flex items-center gap-3 px-3 py-1 bg-[#E2F4EC] rounded border border-[#131126] text-[11px]">
                    <span>Lvl {tb.level || 1}</span>
                    <span>{tb.xp || 0} XP</span>
                    <span>{tb.victories || 0} Wins</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default MentalHealthSection;
