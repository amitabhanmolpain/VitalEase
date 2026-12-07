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
  Users,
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

  const assessmentQuestions = [
    {
      id: 1,
      question: "How would you rate your overall mood over the past week?",
      type: "scale",
      options: ["Very Poor", "Poor", "Fair", "Good", "Excellent"],
      icon: Heart
    },
    {
      id: 2,
      question: "How well have you been sleeping lately?",
      type: "scale",
      options: ["Very Poor", "Poor", "Fair", "Good", "Excellent"],
      icon: Brain
    },
    {
      id: 3,
      question: "Do you feel stressed or overwhelmed?",
      type: "scale",
      options: ["Never", "Rarely", "Sometimes", "Often", "Always"],
      icon: Brain
    },
    {
      id: 4,
      question: "How often do you engage in activities you enjoy?",
      type: "scale",
      options: ["Never", "Rarely", "Sometimes", "Often", "Daily"],
      icon: Heart
    },
    {
      id: 5,
      question: "How comfortable are you sharing your feelings with others?",
      type: "scale",
      options: ["Very Uncomfortable", "Uncomfortable", "Neutral", "Comfortable", "Very Comfortable"],
      icon: MessageCircle
    },
    {
      id: 6,
      question: "Have you experienced any significant life changes recently?",
      type: "yesno",
      options: ["Yes", "No"],
      icon: Brain
    },
    {
      id: 7,
      question: "Do you have a support system (family/friends) you can rely on?",
      type: "yesno",
      options: ["Yes", "No"],
      icon: Users
    }
  ];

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
    const scaleAnswers = Object.values(finalAnswers).slice(0, 5);
    const scaleValues = scaleAnswers.map(answer => {
      const scales = ["Very Poor", "Poor", "Fair", "Good", "Excellent", "Never", "Rarely", "Sometimes", "Often", "Always", "Daily", "Very Uncomfortable", "Uncomfortable", "Neutral", "Comfortable", "Very Comfortable"];
      return scales.indexOf(answer) % 5;
    });

    const averageScore = scaleValues.reduce((a, b) => a + b, 0) / scaleValues.length;

    let level = "";
    let recommendations = [];
    let color = "";

    if (averageScore >= 3.5) {
      level = "Great Mental Health";
      color = "green";
      recommendations = [
        "Continue your healthy lifestyle habits",
        "Maintain your support system connections",
        "Keep practicing self-care activities",
        "Consider helping others with mental health awareness"
      ];
    } else if (averageScore >= 2.5) {
      level = "Good with Room for Improvement";
      color = "blue";
      recommendations = [
        "Try incorporating daily mindfulness exercises",
        "Establish a consistent sleep schedule",
        "Engage in regular physical activity",
        "Consider talking to someone you trust for additional support"
      ];
    } else if (averageScore >= 1.5) {
      level = "Moderate Concerns";
      color = "yellow";
      recommendations = [
        "Consider speaking with a mental health professional or counselor",
        "Practice stress-reduction techniques daily",
        "Reach out to your support system regularly",
        "Explore gentle guided rooms at your own pace",
        "Prioritize self-care and rest"
      ];
    } else {
      level = "Needs Attention";
      color = "red";
      recommendations = [
        "Consider speaking with a trusted counselor, doctor, or helpline professional",
        "Reach out to crisis support if you're feeling overwhelmed",
        "Don't hesitate to contact emergency services if needed",
        "Connect with your support system immediately",
        "Remember: seeking help is a sign of strength"
      ];
    }

    const results = {
      score: averageScore,
      level,
      color,
      recommendations
    };

    setAssessmentResults(results);
    setHasCompletedAssessment(true);
    setActiveTab("results");
    localStorage.setItem('mentalHealthAssessmentCompleted', 'true');
    localStorage.setItem('mentalHealthAssessmentResults', JSON.stringify(results));
    toast.success('Assessment completed successfully');

    submitAssessmentToBackend(finalAnswers, results);
  };

  const submitAssessmentToBackend = async (finalAnswers, results) => {
    try {
      const payload = {
        questions: assessmentQuestions,
        responses: Object.entries(finalAnswers).map(([, answer], i) => ({
          question_id: assessmentQuestions[i].id,
          answer,
          is_correct: null
        })),
        score: results.score
      };
      await assessmentAPI.createAssessment(payload);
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
    { id: 1, title: "5-Minute Breathing", icon: Brain, duration: "5 min", description: "Deep breathing exercises" },
    { id: 2, title: "Guided Meditation", icon: Heart, duration: "10 min", description: "Calm your mind" },
    { id: 3, title: "Gratitude Exercise", icon: CheckCircle, duration: "5 min", description: "Count your blessings" },
    { id: 4, title: "Body Scan Relaxation", icon: Brain, duration: "15 min", description: "Full body awareness" },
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
      cardBg: "bg-[#FF7466]",
    },
    {
      id: 2,
      title: "Text Support (US/Intl)",
      description: "Text HOME to 741741 for crisis support",
      contact: "741741",
      icon: MessageCircle,
      cardBg: "bg-[#F5B700]",
    },
    {
      id: 3,
      title: "Trusted Care & Emergency",
      description: "Reach out to local emergency or a trusted person",
      contact: "Available 24/7",
      icon: Video,
      cardBg: "bg-[#FDF5DC]",
    },
  ];

  const resultBannerClass =
    assessmentResults?.color === 'green' ? 'bg-[#FDF5DC]' :
    assessmentResults?.color === 'blue' ? 'bg-white' :
    assessmentResults?.color === 'yellow' ? 'bg-[#F5B700]' :
    'bg-[#FF7466]';

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header Banner */}
      <div className="bg-[#F5B700] border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3.5 mb-2.5">
          <span className="w-11 h-11 rounded-lg bg-white border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] flex items-center justify-center shrink-0">
            <Heart size={22} className="text-[#c73c2e]" strokeWidth={2.25} />
          </span>
          <h1 className="font-pixel-title text-[18px] sm:text-[24px] leading-[1.4] text-[#14120F]">
            Mental Health &amp; Wellness
          </h1>
        </div>
        <p className="font-retro-mono text-xs sm:text-[14px] text-[#242019] leading-relaxed">
          You&apos;re not alone. Go at your own pace in a quiet, supportive space.
        </p>
      </div>

      {/* Sub-Tabs */}
      {hasCompletedAssessment && activeTab !== "leaderboard" && (
        <div className="flex flex-wrap gap-3">
          {[
            { id: "results", label: "Your Results", icon: Lightbulb },
            { id: "games", label: "Mental Health Games", icon: Gamepad2 },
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
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 border-[#14120F] font-retro-mono text-xs transition ${
                  isActive
                    ? "bg-[#F5B700] font-bold text-[#14120F] shadow-[3px_3px_0_#14120F]"
                    : "bg-white text-[#14120F] shadow-[2px_2px_0_#14120F] hover:bg-[#FDF5DC]"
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
        <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8">
          <div className="max-w-2xl mx-auto">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3 font-retro-mono text-xs font-bold text-[#14120F]">
                <span>Question {currentQuestion + 1} of {assessmentQuestions.length}</span>
                <span>{Math.round(((currentQuestion + 1) / assessmentQuestions.length) * 100)}%</span>
              </div>
              <div className="w-full bg-[#FDF6DE] border-2 border-[#14120F] rounded-full h-3.5 overflow-hidden">
                <div
                  className="bg-[#F5B700] h-full transition-all duration-300"
                  style={{ width: `${((currentQuestion + 1) / assessmentQuestions.length) * 100}%` }}
                />
              </div>
            </div>

            {assessmentQuestions[currentQuestion] && (
              <div className="text-center">
                <div className="w-16 h-16 rounded-xl bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] flex items-center justify-center mx-auto mb-6">
                  {(() => {
                    const Icon = assessmentQuestions[currentQuestion].icon;
                    return <Icon size={28} className="text-[#14120F]" />;
                  })()}
                </div>
                <h3 className="font-pixel-title text-sm sm:text-base leading-relaxed text-[#14120F] mb-8">
                  {assessmentQuestions[currentQuestion].question}
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {assessmentQuestions[currentQuestion].options.map((option, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAnswerSelect(option)}
                      className="p-4 rounded-lg bg-[#FDF6DE] hover:bg-[#F5B700] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] font-retro-mono font-bold text-xs sm:text-sm text-[#14120F] transition"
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
          <div className={`${resultBannerClass} border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8`}>
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-lg bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] flex items-center justify-center shrink-0">
                <Lightbulb size={26} className="text-[#14120F]" />
              </div>
              <div>
                <h2 className="font-pixel-title text-base sm:text-xl leading-snug text-[#14120F]">
                  {assessmentResults.level}
                </h2>
                <p className="font-retro-mono text-xs text-[#242019] mt-1">Based on your check-in</p>
              </div>
            </div>

            <div className="bg-white/90 border-2 border-[#14120F] rounded-lg p-5 space-y-3 mt-4">
              <h3 className="font-retro-mono font-bold text-sm text-[#14120F] mb-2">
                Personalized Recommendations:
              </h3>
              {assessmentResults.recommendations.map((rec, idx) => (
                <div key={idx} className="flex items-start gap-3 font-retro-mono text-xs sm:text-[13px] text-[#242019]">
                  <CheckCircle size={17} className="text-[#14120F] mt-0.5 flex-shrink-0" />
                  <span className="leading-relaxed">{rec}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={resetAssessment}
              className="mt-6 px-5 py-2.5 rounded-md bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] font-retro-mono font-bold text-xs text-[#14120F] transition"
            >
              Retake Assessment
            </button>
          </div>

          {/* Crisis Support */}
          {assessmentResults.color === 'red' && (
            <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6">
              <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F] mb-4 flex items-center gap-2.5">
                <Phone size={20} className="text-[#c73c2e]" />
                <span>Immediate Support Available</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {supportResources.map((resource) => {
                  const Icon = resource.icon;
                  return (
                    <div
                      key={resource.id}
                      className={`${resource.cardBg} border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-lg p-5 text-[#14120F]`}
                    >
                      <Icon size={24} className="mb-2" />
                      <h4 className="font-retro-mono font-bold text-sm">{resource.title}</h4>
                      <p className="font-retro-mono text-xs text-[#242019] my-2">{resource.description}</p>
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
      {activeTab === "games" && hasCompletedAssessment && (
        <div className="space-y-6">
          <div className="bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-7">
            <div className="flex items-center gap-3 mb-2">
              <Gamepad2 size={24} className="text-[#14120F]" />
              <h2 className="font-pixel-title text-base sm:text-lg text-[#14120F]">
                Mental Health Games
              </h2>
            </div>
            <p className="font-retro-mono text-xs sm:text-sm text-[#2C261F]">
              Build calm, reframe heavy thoughts, and track small daily wins at your own pace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Sanctuary Suites Card */}
            <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="w-full h-44 bg-[#14120F] border-b-[3px] border-[#14120F] overflow-hidden">
                  <img
                    src="/santuary suites image.png"
                    alt="Sanctuary Suites"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <h3 className="font-pixel-title text-sm text-[#14120F] mb-2">Sanctuary Suites</h3>
                  <p className="font-retro-mono font-bold text-xs text-[#9c6300] mb-2">
                    Every room holds a different struggle.
                  </p>
                  <p className="font-retro-mono text-xs leading-relaxed text-[#2C261F]">
                    Step into a quiet palace built from your own mind. Walk in, talk it through, and leave a little lighter at your own pace.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => navigate('/games/reframe')}
                  className="w-full py-3 bg-[#F5B700] hover:bg-[#e8ae00] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg font-retro-mono font-bold text-xs text-[#14120F] flex items-center justify-center gap-2 transition"
                >
                  <Brain size={18} />
                  <span>Start Game</span>
                </button>
              </div>
            </div>

            {/* Clarity Strike Card */}
            <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="w-full h-44 bg-[#14120F] border-b-[3px] border-[#14120F] overflow-hidden">
                  <img
                    src="/clarity strike image.png"
                    alt="Clarity Strike"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <h3 className="font-pixel-title text-sm text-[#14120F] mb-2">Clarity Strike</h3>
                  <p className="font-retro-mono font-bold text-xs text-[#c73c2e] mb-2">
                    Push back against unhelpful thoughts.
                  </p>
                  <p className="font-retro-mono text-xs leading-relaxed text-[#2C261F]">
                    Face a thought that&apos;s been weighing on you. Write an honest, balanced response and watch its grip soften.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => navigate('/games/thought-battle')}
                  className="w-full py-3 bg-[#FF7466] hover:bg-[#f26455] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg font-retro-mono font-bold text-xs text-[#14120F] flex items-center justify-center gap-2 transition"
                >
                  <Swords size={18} />
                  <span>Start Game</span>
                </button>
              </div>
            </div>

            {/* The Growing Tree Card */}
            <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="w-full h-44 bg-[#14120F] border-b-[3px] border-[#14120F] overflow-hidden">
                  <img
                    src="/growing tree game.png"
                    alt="The Growing Tree"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <h3 className="font-pixel-title text-sm text-[#14120F] mb-2">The Growing Tree</h3>
                  <p className="font-retro-mono font-bold text-xs text-[#2b6a30] mb-2">
                    Proof you kept going, one small step at a time.
                  </p>
                  <p className="font-retro-mono text-xs leading-relaxed text-[#2C261F]">
                    Share what feels heavy, get one tiny step that fits, and watch your tree grow—with zero punishment if you miss a day.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => navigate('/games/growing-tree')}
                  className="w-full py-3 bg-[#FDF5DC] hover:bg-[#F5B700] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg font-retro-mono font-bold text-xs text-[#14120F] flex items-center justify-center gap-2 transition"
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
      {activeTab === "support" && hasCompletedAssessment && (
        <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8">
          <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F] mb-3 flex items-center gap-2.5">
            <Phone size={20} className="text-[#c73c2e]" />
            <span>Immediate Support</span>
          </h3>
          <p className="font-retro-mono text-xs sm:text-sm text-[#2C261F] mb-6">
            If you&apos;re feeling overwhelmed or having thoughts of self-harm, please reach out to real human support right away:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {supportResources.map((resource) => {
              const Icon = resource.icon;
              return (
                <div
                  key={resource.id}
                  className={`${resource.cardBg} border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl p-5 text-[#14120F]`}
                >
                  <Icon size={24} className="mb-3" />
                  <h4 className="font-retro-mono font-bold text-sm">{resource.title}</h4>
                  <p className="font-retro-mono text-xs text-[#242019] my-2">{resource.description}</p>
                  <p className="font-pixel-title text-xs mt-3">{resource.contact}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Self-Care Tab */}
      {activeTab === "self-care" && hasCompletedAssessment && (
        <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8">
          <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F] mb-6">
            Self-Care Activities
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {selfCareActivities.map((activity) => {
              const Icon = activity.icon;
              return (
                <button
                  key={activity.id}
                  type="button"
                  className="p-5 bg-[#FDF6DE] hover:bg-[#F5B700] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl text-left transition"
                >
                  <Icon size={24} className="text-[#14120F] mb-3" />
                  <h4 className="font-retro-mono font-bold text-sm text-[#14120F] mb-1">{activity.title}</h4>
                  <p className="font-retro-mono text-xs text-[#2C261F] mb-3">{activity.description}</p>
                  <span className="inline-block px-2.5 py-1 bg-white border border-[#14120F] rounded font-retro-mono font-bold text-[11px] text-[#14120F]">
                    {activity.duration}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Journal Tab */}
      {activeTab === "journal" && hasCompletedAssessment && (
        <div className="space-y-6">
          <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8">
            <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F] mb-4">
              Today&apos;s Journal Entry
            </h3>
            <textarea
              value={journalEntry}
              onChange={(e) => setJournalEntry(e.target.value)}
              placeholder="How are you feeling? What's on your mind today?"
              className="w-full h-44 px-4 py-3 rounded-lg bg-[#FDF6DE] focus:bg-white border-2 border-[#14120F] font-retro-mono text-xs sm:text-sm text-[#14120F] placeholder:text-[#574E42] focus:outline-none transition resize-none"
            />
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mt-4">
              <p className="font-retro-mono text-xs text-[#453D32] flex items-center gap-2">
                <CheckCircle size={15} className="text-[#14120F]" />
                <span>Your journal entries stay private to you</span>
              </p>
              <button
                type="button"
                onClick={handleJournalSave}
                disabled={!journalEntry.trim()}
                className="px-5 py-2.5 rounded-md bg-[#F5B700] hover:bg-[#e8ae00] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] font-retro-mono font-bold text-xs text-[#14120F] flex items-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send size={15} />
                <span>Save Entry</span>
              </button>
            </div>
          </div>

          <div className="bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8">
            <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F] mb-4">
              Journal Prompts
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {journalPrompts.map((prompt, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setJournalEntry(prompt + "\n\n")}
                  className="text-left p-4 bg-white hover:bg-[#F5B700] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg transition group"
                >
                  <ArrowRight size={16} className="text-[#14120F] mb-2 group-hover:translate-x-1 transition" />
                  <p className="font-retro-mono text-xs sm:text-[13px] text-[#14120F]">{prompt}</p>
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
      <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-8 font-retro-mono text-sm text-[#14120F]">
        Loading leaderboard...
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Combined Level Card */}
      <div className="bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-[#F5B700] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] flex items-center justify-center shrink-0">
              <Trophy size={28} className="text-[#14120F]" />
            </div>
            <div>
              <h2 className="font-pixel-title text-lg sm:text-2xl text-[#14120F]">
                Combined Level {level}
              </h2>
              <p className="font-retro-mono text-xs text-[#2C261F] mt-1">
                Progress across Sanctuary Suites, Thought Battle &amp; Growing Tree
              </p>
            </div>
          </div>
          <div className="bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg px-4 py-2.5 text-center sm:text-right">
            <p className="font-retro-mono text-[11px] text-[#574E42]">Total XP</p>
            <p className="font-pixel-title text-base sm:text-lg text-[#14120F] mt-0.5">{xp}</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between font-retro-mono text-xs font-bold text-[#14120F]">
            <span>Progress to Level {level + 1}</span>
            <span>{xpProgress} / 100 XP</span>
          </div>
          <div className="w-full bg-white border-2 border-[#14120F] rounded-full h-4 overflow-hidden">
            <div
              className="bg-[#F5B700] h-full transition-all duration-500"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
          <p className="font-retro-mono text-[11px] text-[#453D32]">
            {xpToNextLevel} XP needed for next level
          </p>
        </div>
      </div>

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border-[3px] border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl p-5">
          <Swords size={22} className="text-[#14120F] mb-2" />
          <p className="font-retro-mono text-xs text-[#453D32]">Total Battles</p>
          <p className="font-pixel-title text-xl text-[#14120F] mt-1.5">{totalBattles}</p>
        </div>

        <div className="bg-[#F5B700] border-[3px] border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl p-5">
          <Trophy size={22} className="text-[#14120F] mb-2" />
          <p className="font-retro-mono text-xs text-[#242019]">Victories</p>
          <p className="font-pixel-title text-xl text-[#14120F] mt-1.5">{victories}</p>
        </div>

        <div className="bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl p-5">
          <Zap size={22} className="text-[#14120F] mb-2" />
          <p className="font-retro-mono text-xs text-[#453D32]">Current Streak</p>
          <p className="font-pixel-title text-xl text-[#14120F] mt-1.5">{streak}</p>
        </div>

        <div className="bg-[#FF7466] border-[3px] border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl p-5">
          <Award size={22} className="text-[#14120F] mb-2" />
          <p className="font-retro-mono text-xs text-[#242019]">Win Rate</p>
          <p className="font-pixel-title text-xl text-[#14120F] mt-1.5">{winRate}%</p>
        </div>
      </div>

      {/* Streak Calendar */}
      <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-[#FDF5DC] border-2 border-[#14120F] flex items-center justify-center shrink-0">
              <Calendar size={20} className="text-[#14120F]" />
            </span>
            <div>
              <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F]">Activity Streak</h3>
              <p className="font-retro-mono text-xs text-[#453D32] mt-0.5">
                {new Date(month.year, month.month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>
          <div className="font-retro-mono text-xs font-bold text-[#14120F] bg-[#F5B700] border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] rounded-md px-3.5 py-2">
            Current Streak: {currentStreak} days
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2.5">
          {calendarDays.map((day, idx) => (
            <div key={idx} className="relative">
              <div
                className={`aspect-square rounded-lg border-2 border-[#14120F] flex flex-col items-center justify-center transition ${
                  day.hasActivity
                    ? day.isToday
                      ? 'bg-[#F5B700] shadow-[2px_2px_0_#14120F]'
                      : 'bg-[#FF7466]/85 shadow-[2px_2px_0_#14120F]'
                    : day.isToday
                      ? 'bg-[#FDF5DC] shadow-[2px_2px_0_#14120F]'
                      : 'bg-[#FDF6DE]/60'
                }`}
              >
                <span className="font-retro-mono text-[10px] text-[#2C261F]">
                  {day.dayName.slice(0, 1)}
                </span>
                <span className="font-retro-mono font-bold text-sm text-[#14120F]">
                  {day.date}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 mt-6 font-retro-mono text-xs text-[#14120F]">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-[#FF7466]/85 border-2 border-[#14120F] rounded" />
            <span>Played</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-[#F5B700] border-2 border-[#14120F] rounded" />
            <span>Today</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-[#FDF6DE] border-2 border-[#14120F] rounded" />
            <span>Not Played</span>
          </div>
        </div>
      </div>

      {/* Game Levels Scoreboard */}
      <div className="bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <Target size={22} className="text-[#14120F]" />
          <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F]">
            Game Levels Scoreboard
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: "Sanctuary Suites",
              tag: "Reframing Rooms",
              img: "/santuary suites image.png",
              data: games.reframe || {},
            },
            {
              title: "Thought Battle",
              tag: "Clarity Strike",
              img: "/clarity strike image.png",
              data: games.thoughtbattle || {},
            },
            {
              title: "The Growing Tree",
              tag: "Mindful Growth",
              img: "/growing tree game.png",
              data: games['growing-tree'] || games.growingtree || {},
            },
          ].map((g) => (
            <div
              key={g.title}
              className="bg-white border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="w-full h-32 bg-[#14120F] border-b-2 border-[#14120F] overflow-hidden">
                  <img src={g.img} alt={g.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-4 text-center">
                  <h4 className="font-pixel-title text-xs text-[#14120F] mb-1">{g.title}</h4>
                  <p className="font-retro-mono font-bold text-[11px] uppercase text-[#574E42]">{g.tag}</p>
                </div>
              </div>
              <div className="mx-4 mb-4 p-3 bg-[#FDF6DE] border-2 border-[#14120F] rounded-lg grid grid-cols-3 gap-2 text-center font-retro-mono">
                <div>
                  <p className="text-[10px] font-bold text-[#574E42]">LEVEL</p>
                  <p className="font-bold text-base text-[#14120F]">{g.data.level || 1}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#574E42]">XP</p>
                  <p className="font-bold text-base text-[#14120F]">{g.data.xp || 0}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-[#574E42]">WINS</p>
                  <p className="font-bold text-base text-[#14120F]">{g.data.victories || 0}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Achievements */}
      <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <Award size={22} className="text-[#14120F]" />
          <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F]">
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
                  className="bg-[#FDF6DE] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-xl p-4 text-center"
                >
                  <div className="w-11 h-11 rounded-full bg-[#F5B700] border-2 border-[#14120F] flex items-center justify-center mx-auto mb-2.5">
                    <Trophy size={18} className="text-[#14120F]" />
                  </div>
                  <p className="font-retro-mono font-bold text-xs text-[#14120F]">{achievement.title}</p>
                  <p className="font-retro-mono text-[11px] text-[#574E42] mt-1">
                    {new Date(achievement.earned_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
          </div>
        ) : (
          <div className="text-center py-8 font-retro-mono text-xs text-[#453D32]">
            No achievements earned yet. Explore the rooms and games to unlock them!
          </div>
        )}
      </div>

      {/* Global Leaderboard */}
      <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <Trophy size={22} className="text-[#14120F]" />
          <div>
            <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F]">
              Global Player Leaderboard
            </h3>
            <p className="font-retro-mono text-xs text-[#453D32] mt-1">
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
    return <div className="font-retro-mono text-xs text-[#453D32] py-6 text-center">Loading global rankings...</div>;
  }

  if (leaderboard.length === 0) {
    return <div className="font-retro-mono text-xs text-[#453D32] py-6 text-center">No scores recorded yet. Be the first to play!</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse font-retro-mono text-xs text-[#14120F]">
        <thead>
          <tr className="border-b-2 border-[#14120F] text-[11px] font-bold uppercase text-[#453D32]">
            <th className="py-3 px-4">Rank</th>
            <th className="py-3 px-4">Player</th>
            <th className="py-3 px-4 text-center">Level</th>
            <th className="py-3 px-4 text-center">Total XP</th>
            <th className="py-3 px-4 text-center">Wins</th>
            <th className="py-3 px-4 text-center">Thought Battle Stats</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#14120F]/15">
          {leaderboard.map((entry, index) => {
            const tb = entry.thoughtbattle || {};
            return (
              <tr key={entry.user_id || index} className="hover:bg-[#FDF6DE] transition">
                <td className="py-3.5 px-4 font-pixel-title text-xs">
                  #{index + 1}
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-[#F5B700] border-2 border-[#14120F] flex items-center justify-center font-pixel-title text-xs text-[#14120F]">
                      {entry.name ? entry.name.charAt(0).toUpperCase() : 'P'}
                    </div>
                    <p className="font-bold text-xs text-[#14120F]">
                      {entry.name || 'Anonymous Member'}
                    </p>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-center">
                  <span className="px-2.5 py-1 bg-[#FDF5DC] border border-[#14120F] font-bold rounded text-[11px]">
                    Lvl {entry.level || 1}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-center font-bold">
                  {entry.xp || 0} XP
                </td>
                <td className="py-3.5 px-4 text-center font-bold">
                  {entry.total_score || 0}
                </td>
                <td className="py-3.5 px-4 text-center">
                  <div className="inline-flex items-center gap-3 px-3 py-1 bg-[#FDF6DE] rounded border border-[#14120F] text-[11px]">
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
