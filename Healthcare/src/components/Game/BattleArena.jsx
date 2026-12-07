import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Zap, Target, Award, Volume2, VolumeX, Sparkles, Music, Swords, AlertTriangle } from 'lucide-react';
import useGameStore from '../../store/gameStore';
import { statsAPI } from '../../services/statsApi';
import XPBar from './UI/XPBar';
import LevelBadge from './UI/LevelBadge';
import ChoiceButton from './UI/ChoiceButton';
import FeedbackPopup from './UI/FeedbackPopup';
import MusicPlayer from './UI/MusicPlayer';
import DoomsdayDragon from './Enemies/DoomsdayDragon';
import SelfDoubtSlime from './Enemies/SelfDoubtSlime';
import AnxietyGhost from './Enemies/AnxietyGhost';
import HopelessnessTroll from './Enemies/HopelessnessTroll';

const renderBadgeIcon = (name) => {
  return (
    <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-white border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] text-[#14120F]">
      <div className="w-8 h-8 rounded-md bg-[#F5B700] border-2 border-[#14120F] flex items-center justify-center shrink-0">
        <Award size={16} className="text-[#14120F]" />
      </div>
      <span className="font-retro-mono font-bold text-xs whitespace-nowrap">{name}</span>
    </div>
  );
};

const BattleArena = ({ onExit }) => {
  const {
    xp,
    level,
    streak,
    victories,
    badges,
    currentScenario,
    scenarios,
    showResult,
    lastResult,
    soundEnabled,
    loading,
    addXP,
    incrementStreak,
    resetStreak,
    incrementVictories,
    incrementBattles,
    setResult,
    nextScenario,
    toggleSound
  } = useGameStore();

  const [enemyHit, setEnemyHit] = useState(false);
  const [enemyDefeated, setEnemyDefeated] = useState(false);
  const [buttonsDisabled, setButtonsDisabled] = useState(false);
  const [showMusicPlayer, setShowMusicPlayer] = useState(false);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [unlockedBadge, setUnlockedBadge] = useState(null);

  const playLevelUpSound = () => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'triangle';
        osc1.frequency.value = freq;
        gain1.gain.setValueAtTime(0.22, now + idx * 0.07);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.4);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now + idx * 0.07);
        osc1.stop(now + idx * 0.07 + 0.45);
      });
    } catch (e) {
      console.error(e);
    }
  };

  const scenario = scenarios[currentScenario];

  const speakSituation = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.volume = 1.0;
      utterance.rate = 0.95;

      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Zira') || v.name.includes('David')));
      if (voice) {
        utterance.voice = voice;
      }
      window.speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    setDisplayedText('');
    setIsTyping(true);
    let currentIndex = 0;
    const text = scenario.situation;

    speakSituation(text);

    const typingInterval = setInterval(() => {
      if (currentIndex < text.length) {
        setDisplayedText(text.substring(0, currentIndex + 1));
        if (currentIndex % 3 === 0) {
          import('../EmotionQuest/soundManager').then(module => {
            module.default.playTyping();
          });
        }
        currentIndex++;
      } else {
        setIsTyping(false);
        clearInterval(typingInterval);
      }
    }, 30);

    return () => {
      clearInterval(typingInterval);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentScenario, scenario.situation]);

  const getEnemyComponent = () => {
    switch (scenario.enemy) {
      case 'doomsday-dragon':
        return <DoomsdayDragon isHit={enemyHit} isDefeated={enemyDefeated} />;
      case 'self-doubt-slime':
        return <SelfDoubtSlime isHit={enemyHit} isDefeated={enemyDefeated} />;
      case 'anxiety-ghost':
        return <AnxietyGhost isHit={enemyHit} isDefeated={enemyDefeated} />;
      case 'hopelessness-troll':
        return <HopelessnessTroll isHit={enemyHit} isDefeated={enemyDefeated} />;
      default:
        return <DoomsdayDragon isHit={enemyHit} isDefeated={enemyDefeated} />;
    }
  };

  const getEnemyName = () => {
    switch (scenario.enemy) {
      case 'doomsday-dragon':
        return 'Doomsday Dragon';
      case 'self-doubt-slime':
        return 'Self-Doubt Slime';
      case 'anxiety-ghost':
        return 'Anxiety Ghost';
      case 'hopelessness-troll':
        return 'Hopelessness Troll';
      default:
        return 'Thought Monster';
    }
  };

  const playSound = (type) => {
    if (!soundEnabled) return;

    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    if (type === 'hit') {
      oscillator.frequency.value = 800;
      gainNode.gain.value = 0.25;
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.1);
    } else if (type === 'victory') {
      [523, 659, 784, 1047].forEach((freq, i) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);
        osc.frequency.value = freq;
        gain.gain.value = 0.18;
        osc.start(audioContext.currentTime + i * 0.15);
        osc.stop(audioContext.currentTime + i * 0.15 + 0.2);
      });
    } else if (type === 'wrong') {
      oscillator.frequency.value = 200;
      gainNode.gain.value = 0.18;
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.3);
    }
  };

  const handleChoice = async (option) => {
    setButtonsDisabled(true);
    setEnemyHit(true);
    playSound('hit');

    incrementBattles();

    setTimeout(async () => {
      if (option.isCorrect) {
        setEnemyDefeated(true);
        playSound('victory');

        const oldLevel = level;
        addXP(20);
        incrementStreak();
        incrementVictories();

        const newXP = xp + 20;
        const newLevel = Math.floor(newXP / 100) + 1;
        const isFirstVictory = (victories === 0);

        if (newLevel > oldLevel) {
          setTimeout(() => {
            playLevelUpSound();
            setUnlockedBadge(`Level ${newLevel} Warrior`);
          }, 800);
        } else if (isFirstVictory && !badges.includes("Level 1 Warrior")) {
          setTimeout(() => {
            playLevelUpSound();
            setUnlockedBadge("Level 1 Warrior");
          }, 800);
        } else if (streak + 1 === 5 && !badges.includes("Mind Warrior")) {
          setTimeout(() => {
            playLevelUpSound();
            setUnlockedBadge("Mind Warrior");
          }, 800);
        } else if (streak + 1 === 10 && !badges.includes("Thought Champion")) {
          setTimeout(() => {
            playLevelUpSound();
            setUnlockedBadge("Thought Champion");
          }, 800);
        }

        const correctOption = scenario.options.find(opt => opt.isCorrect);
        setResult({
          isCorrect: true,
          feedback: option.feedback,
          correctAnswer: correctOption.text,
          streak: streak + 1
        });

        try {
          await statsAPI.updateStats({
            game: 'thoughtbattle',
            win: true,
            xp: 20,
            badges: useGameStore.getState().badges
          });
        } catch (error) {
          console.error('Failed to update stats:', error);
        }
      } else {
        playSound('wrong');
        addXP(5);
        resetStreak();

        const correctOption = scenario.options.find(opt => opt.isCorrect);
        setResult({
          isCorrect: false,
          feedback: option.feedback,
          correctAnswer: correctOption.text,
          streak: 0
        });

        try {
          await statsAPI.updateStats({
            game: 'thoughtbattle',
            win: false,
            xp: 5,
            badges: useGameStore.getState().badges
          });
        } catch (error) {
          console.error('Failed to update stats:', error);
        }
      }

      setEnemyHit(false);
    }, 800);
  };

  const handleNext = () => {
    setEnemyDefeated(false);
    setButtonsDisabled(false);
    nextScenario();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF0D1] flex items-center justify-center p-6">
        <div className="bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#14120F] border-t-[#F5B700] mx-auto mb-4" />
          <p className="font-retro-mono font-bold text-sm text-[#14120F]">Loading your progress...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF0D1] relative overflow-hidden">
      <div className="relative z-10 p-5 sm:p-8 max-w-7xl mx-auto">
        {/* Top Bar */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              import('../../components/EmotionQuest/soundManager').then(m => m.default.playClick());
              onExit();
            }}
            onMouseEnter={() => import('../../components/EmotionQuest/soundManager').then(m => m.default.playHover())}
            className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] transition"
          >
            <ArrowLeft size={16} />
            <span>Exit Battle</span>
          </button>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                import('../EmotionQuest/soundManager').then(m => m.default.playClick());
                setShowMusicPlayer(prev => !prev);
              }}
              onMouseEnter={() => import('../EmotionQuest/soundManager').then(m => m.default.playHover())}
              title="Play Battle Music"
              className="p-2.5 bg-[#F5B700] hover:bg-[#e8ae00] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md text-[#14120F] transition"
            >
              <Music size={18} />
            </button>

            <button
              type="button"
              onClick={() => {
                import('../EmotionQuest/soundManager').then(m => m.default.playClick());
                toggleSound();
              }}
              onMouseEnter={() => import('../EmotionQuest/soundManager').then(m => m.default.playHover())}
              title={soundEnabled ? "Mute Sound Effects" : "Unmute Sound Effects"}
              className="p-2.5 bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md text-[#14120F] transition"
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          </div>
        </div>

        {/* AI Fallback Notice */}
        {scenario?.isFallback && (
          <div className="mb-6 p-4 rounded-xl bg-[#FDF5DC] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} className="text-[#9c6300] shrink-0" />
              <div>
                <p className="font-retro-mono font-bold text-xs text-[#14120F] uppercase">Offline Scenario Mode</p>
                <p className="font-retro-mono text-xs text-[#2C261F]">
                  {scenario?.aiNotice || "Playing curated CBT battle scenario."}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 bg-[#F5B700] border-2 border-[#14120F] font-retro-mono font-bold text-[11px] rounded text-[#14120F] self-start sm:self-center">
              Offline Mode
            </span>
          </div>
        )}

        {/* Stats Header Bar */}
        <motion.div
          className="bg-white border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl p-5 sm:p-6 mb-6"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-center">
            <div className="flex items-center justify-center">
              <LevelBadge level={level} />
            </div>

            <div className="md:col-span-2 flex items-center">
              <XPBar xp={xp} level={level} />
            </div>

            <div className="grid grid-cols-3 gap-3 md:col-span-2">
              <div className="bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg p-3 text-center">
                <Zap size={18} className="text-[#14120F] mx-auto mb-1" />
                <p className="font-pixel-title text-base text-[#14120F]">{streak}</p>
                <p className="font-retro-mono text-[10px] font-bold uppercase text-[#453D32] mt-0.5">Streak</p>
              </div>

              <div className="bg-[#F5B700] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg p-3 text-center">
                <Target size={18} className="text-[#14120F] mx-auto mb-1" />
                <p className="font-pixel-title text-base text-[#14120F]">{victories}</p>
                <p className="font-retro-mono text-[10px] font-bold uppercase text-[#242019] mt-0.5">Wins</p>
              </div>

              <div className="bg-[#FF7466] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-lg p-3 text-center">
                <Award size={18} className="text-[#14120F] mx-auto mb-1" />
                <p className="font-pixel-title text-base text-[#14120F]">{badges.length}</p>
                <p className="font-retro-mono text-[10px] font-bold uppercase text-[#242019] mt-0.5">Badges</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Battle Arena Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Enemy Stage */}
          <motion.div
            className="bg-[#1F1A29] border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl p-7 min-h-[370px] flex flex-col items-center justify-center relative overflow-hidden"
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            <div className="mb-4 text-center">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-[#FF7466] border-2 border-[#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] mb-3">
                <Swords size={14} />
                <span>ENEMY</span>
              </span>
              <h2 className="font-pixel-title text-lg sm:text-xl text-[#FDF5DC]">{getEnemyName()}</h2>
            </div>

            <div>{getEnemyComponent()}</div>
          </motion.div>

          {/* Situation & Negative Thought */}
          <motion.div
            className="bg-white border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6"
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.15 }}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-[#14120F]" />
                  <span className="font-retro-mono font-bold text-xs uppercase tracking-wider text-[#14120F]">
                    Situation
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => speakSituation(scenario.situation)}
                  title="Read Aloud"
                  className="p-2 bg-[#FDF5DC] hover:bg-[#F5B700] border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] rounded-md text-[#14120F] transition"
                >
                  <Volume2 size={15} />
                </button>
              </div>
              <p className="font-retro-mono text-sm sm:text-base leading-relaxed text-[#14120F] pl-4 border-l-4 border-[#F5B700]">
                {displayedText}
                {isTyping && <span className="animate-pulse">|</span>}
              </p>
            </div>

            <div className="bg-[#FF7466] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl p-5">
              <div className="flex items-center gap-2 mb-2.5 font-retro-mono font-bold text-xs uppercase text-[#14120F]">
                <AlertTriangle size={16} />
                <span>Negative Thought Attack</span>
              </div>
              <p className="font-retro-mono font-bold text-sm sm:text-base italic text-[#14120F] pl-3.5 border-l-4 border-[#14120F]">
                &ldquo;{scenario.negativeThought}&rdquo;
              </p>
            </div>
          </motion.div>
        </div>

        {/* Choice Buttons */}
        <motion.div
          className="bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl p-6 sm:p-7"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h3 className="font-pixel-title text-sm sm:text-base text-[#14120F] mb-5 flex items-center gap-2.5">
            <Swords size={20} />
            <span>Choose Your Response Weapon:</span>
          </h3>
          <div className="space-y-4">
            {scenario.options.map((option, index) => (
              <ChoiceButton
                key={index}
                option={option}
                index={index}
                onClick={handleChoice}
                disabled={buttonsDisabled}
              />
            ))}
          </div>
        </motion.div>

        {/* Badges Display */}
        {badges.length > 0 && (
          <div className="mt-6 bg-white border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6">
            <h4 className="font-pixel-title text-xs sm:text-sm text-[#14120F] mb-4 flex items-center gap-2">
              <Award size={18} />
              <span>Your Badges</span>
            </h4>
            <div className="flex flex-wrap gap-3">
              {badges.map((badge, idx) => (
                <div key={idx}>{renderBadgeIcon(badge)}</div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Feedback Popup */}
      <AnimatePresence>
        {showResult && lastResult && (
          <FeedbackPopup result={lastResult} onNext={handleNext} />
        )}
      </AnimatePresence>

      {/* Music Player Modal */}
      <AnimatePresence>
        {showMusicPlayer && <MusicPlayer onClose={() => setShowMusicPlayer(false)} />}
      </AnimatePresence>

      {/* Badge Unlock Popup */}
      <AnimatePresence>
        {unlockedBadge && (
          <motion.div
            className="fixed inset-0 bg-black/65 flex items-center justify-center z-[150] p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[8px_8px_0_#14120F] p-8 rounded-xl max-w-sm w-full text-center text-[#14120F]"
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.85 }}
            >
              <div className="w-16 h-16 rounded-xl bg-[#F5B700] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] flex items-center justify-center mx-auto mb-4">
                <Award size={32} className="text-[#14120F]" />
              </div>
              <h3 className="font-pixel-title text-lg text-[#14120F] mb-2">UNLOCKED!</h3>
              <p className="font-retro-mono text-xs text-[#2C261F] mb-5">
                You earned a new Badge of Honor!
              </p>

              <div className="flex justify-center mb-6">
                {renderBadgeIcon(unlockedBadge)}
              </div>

              <button
                type="button"
                onClick={() => setUnlockedBadge(null)}
                className="w-full py-3 bg-[#F5B700] hover:bg-[#e8ae00] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md font-retro-mono font-bold text-sm text-[#14120F]"
              >
                AWESOME!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BattleArena;
