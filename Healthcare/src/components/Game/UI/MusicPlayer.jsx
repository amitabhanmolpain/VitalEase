import { motion } from 'framer-motion';
import { X, Music, Minimize2, Play, Pause } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

const MusicPlayer = ({ onClose }) => {
  const [isMinimized, setIsMinimized] = useState(true);
  const [playing, setPlaying] = useState(true);
  const audioCtxRef = useRef(null);
  const masterGainRef = useRef(null);
  const isPlayingRef = useRef(true);

  useEffect(() => {
    let timer = null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.15, ctx.currentTime);
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;

      const chordProgressions = [
        [261.63, 329.63, 392.00],
        [220.00, 261.63, 329.63],
        [174.61, 220.00, 261.63],
        [196.00, 246.94, 293.66]
      ];

      let chordIdx = 0;
      let noteIdx = 0;

      const playNextSynthNote = () => {
        if (!isPlayingRef.current || !audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }

        const chord = chordProgressions[chordIdx];
        const freq = chord[noteIdx];

        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        noteGain.gain.setValueAtTime(0.08, ctx.currentTime);
        noteGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

        osc.connect(noteGain);
        noteGain.connect(masterGain);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);

        noteIdx++;
        if (noteIdx >= chord.length) {
          noteIdx = 0;
          chordIdx = (chordIdx + 1) % chordProgressions.length;
        }
      };

      timer = setInterval(playNextSynthNote, 300);

      const duckingInterval = setInterval(() => {
        if (masterGainRef.current && audioCtxRef.current) {
          const isSpeaking = window.speechSynthesis && window.speechSynthesis.speaking;
          const targetVol = !isPlayingRef.current ? 0 : isSpeaking ? 0.03 : 0.15;
          masterGainRef.current.gain.setTargetAtTime(targetVol, audioCtxRef.current.currentTime, 0.1);
        }
      }, 100);

      return () => {
        clearInterval(timer);
        clearInterval(duckingInterval);
        isPlayingRef.current = false;
        if (audioCtxRef.current) {
          audioCtxRef.current.close();
        }
      };
    } catch (e) {
      console.log("Web Audio Ambient Synth Init Error:", e);
    }
  }, []);

  const handleTogglePlay = () => {
    if (!masterGainRef.current || !audioCtxRef.current) return;
    if (isPlayingRef.current) {
      isPlayingRef.current = false;
      setPlaying(false);
      masterGainRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
    } else {
      isPlayingRef.current = true;
      setPlaying(true);
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      masterGainRef.current.gain.setValueAtTime(0.15, audioCtxRef.current.currentTime);
    }
  };

  if (isMinimized) {
    return (
      <button
        type="button"
        onClick={() => setIsMinimized(false)}
        title="Open Battle Music Controls"
        className="fixed bottom-6 right-6 z-[100] p-3.5 bg-[#F5B700] hover:bg-[#e8ae00] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl text-[#14120F] transition"
      >
        <Music size={22} />
      </button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/65 flex items-center justify-center z-[100] p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md"
      >
        <div className="flex justify-end gap-2 mb-2.5">
          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            className="px-3 py-1.5 bg-white hover:bg-[#FDF5DC] border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] flex items-center gap-1.5"
          >
            <Minimize2 size={14} />
            <span>Minimize</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 bg-[#FF7466] hover:bg-[#f26455] border-2 border-[#14120F] shadow-[2px_2px_0_#14120F] rounded-md font-retro-mono font-bold text-xs text-[#14120F] flex items-center gap-1.5"
          >
            <X size={14} />
            <span>Close</span>
          </button>
        </div>

        <div className="bg-[#FDF5DC] border-[3px] border-[#14120F] shadow-[6px_6px_0_#14120F] rounded-xl p-7 text-center text-[#14120F]">
          <button
            type="button"
            onClick={handleTogglePlay}
            title="Click to Pause/Play"
            className="w-20 h-20 mx-auto mb-4 bg-[#F5B700] hover:bg-[#e8ae00] border-2 border-[#14120F] shadow-[4px_4px_0_#14120F] rounded-xl flex items-center justify-center transition"
          >
            {playing ? <Pause size={32} /> : <Play size={32} />}
          </button>
          <h3 className="font-pixel-title text-sm text-[#14120F] mb-2">
            {playing ? 'Battle Music Playing' : 'Music Paused'}
          </h3>
          <p className="font-retro-mono text-xs text-[#2C261F] mb-4">
            Gentle ambient synth—automatically softens when scenarios are spoken aloud.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default MusicPlayer;
