import { Trophy, Swords, Shield, Brain, Heart, ArrowRight, ArrowLeft, Music, RotateCcw, Gamepad2 } from 'lucide-react';
import { useState } from 'react';
import MusicPlayer from './UI/MusicPlayer';

const GameStart = ({ onStart, onExit }) => {
  const [showMusicPlayer, setShowMusicPlayer] = useState(false);

  return (
    <div className="min-h-screen bg-[#E2F4EC] flex items-center justify-center p-6 sm:p-10 relative overflow-hidden">
      {/* Top Bar Controls */}
      {onExit && (
        <button
          type="button"
          onClick={() => {
            import('../EmotionQuest/soundManager').then(m => m.default.playClick());
            onExit();
          }}
          onMouseEnter={() => import('../EmotionQuest/soundManager').then(m => m.default.playHover())}
          className="absolute top-6 left-6 z-20 flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#F4FAF7] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg font-retro-mono font-bold text-xs text-[#131126] transition"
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
          className="px-4 py-2.5 bg-[#6BE8B9] hover:bg-[#57dca9] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg font-retro-mono font-bold text-xs text-[#131126] flex items-center gap-2 transition"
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
          className="px-4 py-2.5 bg-white hover:bg-[#FDD0DC] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg font-retro-mono font-bold text-xs text-[#131126] flex items-center gap-2 transition"
        >
          <RotateCcw size={16} />
          <span className="hidden sm:inline">Reset Level</span>
        </button>
      </div>

      <div className="relative z-10 max-w-5xl w-full pt-14 sm:pt-10">
        {/* Title Section */}
        <div className="text-center mb-10">
          <div className="w-24 h-24 mx-auto mb-5 bg-[#6847FF] border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-2xl flex items-center justify-center">
            <Swords size={44} className="text-white" strokeWidth={2.25} />
          </div>

          <h1 className="font-pixel-title text-[26px] sm:text-[36px] leading-[1.4] text-[#131126] mb-3">
            Thought Battle Arena
          </h1>

          <p className="font-retro-mono font-bold text-sm sm:text-base text-[#24213A]">
            Challenge unhelpful thoughts through gentle CBT practice
          </p>
        </div>

        {/* Description & Feature Grid */}
        <div className="bg-white border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-2xl p-6 sm:p-8 mb-7">
          <p className="font-retro-mono text-xs sm:text-sm leading-relaxed text-[#24213A] text-center max-w-3xl mx-auto mb-7">
            Welcome! Face unhelpful thoughts as playful pixel enemies and answer with grounded, balanced responses based on Cognitive Behavioral Therapy principles.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-[#D5C7FF] border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5 text-left">
              <div className="w-10 h-10 rounded-lg bg-white border-2 border-[#131126] flex items-center justify-center mb-3">
                <Shield size={20} className="text-[#131126]" />
              </div>
              <h3 className="font-retro-mono font-bold text-sm text-[#131126] mb-1.5">Challenge Thoughts</h3>
              <p className="font-retro-mono text-xs leading-relaxed text-[#24213A]">
                Spot and reframe negative thinking patterns
              </p>
            </div>

            <div className="bg-[#BCE0FD] border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5 text-left">
              <div className="w-10 h-10 rounded-lg bg-white border-2 border-[#131126] flex items-center justify-center mb-3">
                <Brain size={20} className="text-[#131126]" />
              </div>
              <h3 className="font-retro-mono font-bold text-sm text-[#131126] mb-1.5">Learn CBT</h3>
              <p className="font-retro-mono text-xs leading-relaxed text-[#24213A]">
                Practice grounded reflection skills step by step
              </p>
            </div>

            <div className="bg-[#6BE8B9] border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5 text-left">
              <div className="w-10 h-10 rounded-lg bg-white border-2 border-[#131126] flex items-center justify-center mb-3">
                <Trophy size={20} className="text-[#131126]" />
              </div>
              <h3 className="font-retro-mono font-bold text-sm text-[#131126] mb-1.5">Level Up</h3>
              <p className="font-retro-mono text-xs leading-relaxed text-[#24213A]">
                Earn XP, badges, and track your calm streaks
              </p>
            </div>

            <div className="bg-[#FDD0DC] border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5 text-left">
              <div className="w-10 h-10 rounded-lg bg-white border-2 border-[#131126] flex items-center justify-center mb-3">
                <Heart size={20} className="text-[#131126]" />
              </div>
              <h3 className="font-retro-mono font-bold text-sm text-[#131126] mb-1.5">Build Resilience</h3>
              <p className="font-retro-mono text-xs leading-relaxed text-[#24213A]">
                Strengthen steady, kind self-talk over time
              </p>
            </div>
          </div>
        </div>

        {/* How to Play */}
        <div className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-2xl p-6 sm:p-7 mb-7">
          <h2 className="font-pixel-title text-sm sm:text-base text-[#131126] mb-5 flex items-center justify-center gap-2.5">
            <Gamepad2 size={20} className="text-[#6847FF]" />
            <span>How to Play</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-retro-mono text-[#131126]">
            {[
              { step: '1', title: 'Face the Monster', desc: 'A negative thought appears as a playful enemy.', bg: 'bg-[#D5C7FF]' },
              { step: '2', title: 'Choose Your Response', desc: 'Select the calmest, most balanced CBT response.', bg: 'bg-[#BCE0FD]' },
              { step: '3', title: 'Learn & Earn XP', desc: 'Balanced answers earn +20 XP and clear the round.', bg: 'bg-[#6BE8B9]' },
              { step: '4', title: 'Build Streaks', desc: '5 wins in a row unlocks the Mind Warrior badge.', bg: 'bg-[#FDD0DC]' },
            ].map((item) => (
              <div key={item.step} className="flex items-start gap-3 bg-[#F4FAF7] border-2 border-[#131126] rounded-xl p-3.5">
                <span className={`w-7 h-7 rounded-md ${item.bg} border-2 border-[#131126] font-pixel-title text-[10px] flex items-center justify-center shrink-0`}>
                  {item.step}
                </span>
                <div>
                  <h4 className="font-bold text-xs mb-1 text-[#131126]">{item.title}</h4>
                  <p className="text-xs text-[#24213A]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Start Button */}
        <button
          type="button"
          onClick={() => {
            import('../EmotionQuest/soundManager').then(m => m.default.playClick());
            onStart();
          }}
          onMouseEnter={() => import('../EmotionQuest/soundManager').then(m => m.default.playHover())}
          className="w-full py-5 bg-[#6847FF] hover:bg-[#5837f0] border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-2xl font-pixel-title text-base sm:text-lg text-white flex items-center justify-center gap-3 transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[3px_3px_0_#131126]"
        >
          <Swords size={24} />
          <span>Start Battle</span>
          <ArrowRight size={24} />
        </button>

        <p className="text-center font-retro-mono text-xs text-[#383452] mt-5">
          Based on Cognitive Behavioral Therapy • Build Calm • Go at Your Own Pace
        </p>
      </div>

      {/* Music Player Modal */}
      {showMusicPlayer && <MusicPlayer onClose={() => setShowMusicPlayer(false)} />}
    </div>
  );
};

export default GameStart;
