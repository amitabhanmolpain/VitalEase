import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Swords, Shield, Brain, Heart, ArrowRight, ArrowLeft, Music, RotateCcw, Gamepad2 } from 'lucide-react';
import { useState } from 'react';
import MusicPlayer from './UI/MusicPlayer';

const GameStart = ({ onStart, onExit }) => {
  const [showMusicPlayer, setShowMusicPlayer] = useState(false);

  return (
    <div className="min-h-screen bg-[#FBF0D1] flex items-center justify-center p-6 sm:p-10 relative overflow-hidden">
      {/* Top Bar Controls */}
      {onExit && (
        <button
          type="button"
          onClick={() => {
            import('../EmotionQuest/soundManager').then(m => m.default.playClick());
            onExit();
          }}
          onMouseEnter={() => import('../EmotionQuest/soundManager').then(m => m.default.playHover())}
          className="absolute top-6 left-6 z-20 flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] transition"
        >
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </button>
      )}

      <div className="absolute top-6 right-6 z-20 flex gap-3">
        <button
          type="button"
          onClick={() => {
            import('../EmotionQuest/soundManager').then(m => m.default.playClick());
            setShowMusicPlayer(prev => !prev);
          }}
          onMouseEnter={() => import('../EmotionQuest/soundManager').then(m => m.default.playHover())}
          title="Play Battle Music"
          className="px-4 py-2.5 bg-[#F5B700] hover:bg-[#e8ae00] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] flex items-center gap-2 transition"
        >
          <Music size={16} />
          <span className="hidden sm:inline">{showMusicPlayer ? 'Hide Music' : 'Play Music'}</span>
        </button>

        <button
          type="button"
          onClick={async () => {
            import('../EmotionQuest/soundManager').then(m => m.default.playClick());
            if (window.confirm("Are you sure you want to reset your Thought Battle progress back to Level 1?")) {
              const gameStore = (await import('../../store/gameStore')).default;
              await gameStore.getState().resetGame();
              alert("Your stats have been successfully reset to Level 1!");
            }
          }}
          onMouseEnter={() => import('../EmotionQuest/soundManager').then(m => m.default.playHover())}
          title="Reset Game to Level 1"
          className="px-4 py-2.5 bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[3px_3px_0_#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] flex items-center gap-2 transition"
        >
          <RotateCcw size={16} />
          <span className="hidden sm:inline">Reset Level</span>
        </button>
      </div>

      <div className="relative z-10 max-w-5xl w-full pt-14 sm:pt-10">
        {/* Title Section */}
        <motion.div
          className="text-center mb-10"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          <div className="w-24 h-24 mx-auto mb-5 bg-[#F5B700] border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-2xl flex items-center justify-center">
            <Swords size={44} className="text-[#14120F]" strokeWidth={2.25} />
          </div>

          <h1 className="font-pixel-title text-[26px] sm:text-[36px] leading-[1.4] text-[#14120F] mb-3">
            Thought Battle Arena
          </h1>

          <p className="font-retro-mono font-bold text-sm sm:text-base text-[#2C261F]">
            Challenge unhelpful thoughts through gentle CBT practice
          </p>
        </motion.div>

        {/* Description & Feature Grid */}
        <motion.div
          className="bg-white border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl p-6 sm:p-8 mb-7"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          <p className="font-retro-mono text-xs sm:text-sm leading-relaxed text-[#242019] text-center max-w-3xl mx-auto mb-7">
            Welcome! Face unhelpful thoughts as playful pixel enemies and answer with grounded, balanced responses based on Cognitive Behavioral Therapy principles.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-[#FDF5DC] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-lg p-5 text-left">
              <div className="w-10 h-10 rounded-md bg-white border-2 border-[#14120F] flex items-center justify-center mb-3">
                <Shield size={20} className="text-[#14120F]" />
              </div>
              <h3 className="font-retro-mono font-bold text-sm text-[#14120F] mb-1.5">Challenge Thoughts</h3>
              <p className="font-retro-mono text-xs leading-relaxed text-[#2C261F]">
                Spot and reframe negative thinking patterns
              </p>
            </div>

            <div className="bg-[#F5B700] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-lg p-5 text-left">
              <div className="w-10 h-10 rounded-md bg-white border-2 border-[#14120F] flex items-center justify-center mb-3">
                <Brain size={20} className="text-[#14120F]" />
              </div>
              <h3 className="font-retro-mono font-bold text-sm text-[#14120F] mb-1.5">Learn CBT</h3>
              <p className="font-retro-mono text-xs leading-relaxed text-[#242019]">
                Practice grounded reflection skills step by step
              </p>
            </div>

            <div className="bg-white border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-lg p-5 text-left">
              <div className="w-10 h-10 rounded-md bg-[#F5B700] border-2 border-[#14120F] flex items-center justify-center mb-3">
                <Trophy size={20} className="text-[#14120F]" />
              </div>
              <h3 className="font-retro-mono font-bold text-sm text-[#14120F] mb-1.5">Level Up</h3>
              <p className="font-retro-mono text-xs leading-relaxed text-[#2C261F]">
                Earn XP, badges, and track your calm streaks
              </p>
            </div>

            <div className="bg-[#FF7466] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-lg p-5 text-left">
              <div className="w-10 h-10 rounded-md bg-white border-2 border-[#14120F] flex items-center justify-center mb-3">
                <Heart size={20} className="text-[#14120F]" />
              </div>
              <h3 className="font-retro-mono font-bold text-sm text-[#14120F] mb-1.5">Build Resilience</h3>
              <p className="font-retro-mono text-xs leading-relaxed text-[#242019]">
                Strengthen steady, kind self-talk over time
              </p>
            </div>
          </div>
        </motion.div>

        {/* How to Play */}
        <motion.div
          className="bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[5px_5px_0_#14120F] rounded-xl p-6 sm:p-7 mb-7"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="font-pixel-title text-sm sm:text-base text-[#14120F] mb-5 flex items-center justify-center gap-2.5">
            <Gamepad2 size={20} className="text-[#14120F]" />
            <span>How to Play</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-retro-mono text-[#14120F]">
            {[
              { step: '1', title: 'Face the Monster', desc: 'A negative thought appears as a playful enemy.' },
              { step: '2', title: 'Choose Your Response', desc: 'Select the calmest, most balanced CBT response.' },
              { step: '3', title: 'Learn & Earn XP', desc: 'Balanced answers earn +20 XP and clear the round.' },
              { step: '4', title: 'Build Streaks', desc: '5 wins in a row unlocks the Mind Warrior badge.' },
            ].map((item) => (
              <div key={item.step} className="flex items-start gap-3 bg-white border-2 border-[#14120F] rounded-lg p-3.5">
                <span className="w-7 h-7 rounded bg-[#F5B700] border-2 border-[#14120F] font-pixel-title text-[10px] flex items-center justify-center shrink-0">
                  {item.step}
                </span>
                <div>
                  <h4 className="font-bold text-xs mb-1">{item.title}</h4>
                  <p className="text-xs text-[#2C261F]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Start Button */}
        <button
          type="button"
          onClick={() => {
            import('../EmotionQuest/soundManager').then(m => m.default.playClick());
            onStart();
          }}
          onMouseEnter={() => import('../EmotionQuest/soundManager').then(m => m.default.playHover())}
          className="w-full py-5 bg-[#F5B700] hover:bg-[#e8ae00] border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl font-pixel-title text-base sm:text-lg text-[#14120F] flex items-center justify-center gap-3 transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[3px_3px_0_#14120F]"
        >
          <Swords size={24} />
          <span>Start Battle</span>
          <ArrowRight size={24} />
        </button>

        <p className="text-center font-retro-mono text-xs text-[#453D32] mt-5">
          Based on Cognitive Behavioral Therapy • Build Calm • Go at Your Own Pace
        </p>
      </div>

      {/* Music Player Modal */}
      <AnimatePresence>
        {showMusicPlayer && <MusicPlayer onClose={() => setShowMusicPlayer(false)} />}
      </AnimatePresence>
    </div>
  );
};

export default GameStart;
