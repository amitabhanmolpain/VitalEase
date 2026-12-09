import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, Volume2, Sparkles } from 'lucide-react';

const PHASE_DURATION = 4; // seconds per phase
const TOTAL_CYCLES = 3;

const PHASE_CONFIG = {
  inhale: {
    label: 'Breathe In',
    subtitle: 'Draw calm light deep into your chest',
    monkCue: 'Breathe in slowly.',
    orbGradient: 'from-amber-400 via-orange-500 to-amber-600',
    ringColor: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.55)',
    haloColor: 'rgba(245, 158, 11, 0.28)',
    targetScale: 1.24,
  },
  hold: {
    label: 'Hold Gently',
    subtitle: 'Rest in stillness, let thoughts soften',
    monkCue: 'Hold gently.',
    orbGradient: 'from-yellow-300 via-amber-400 to-orange-500',
    ringColor: '#fde68a',
    glowColor: 'rgba(253, 224, 71, 0.6)',
    haloColor: 'rgba(253, 224, 71, 0.3)',
    targetScale: 1.24,
  },
  exhale: {
    label: 'Breathe Out',
    subtitle: 'Release tension slowly like incense smoke',
    monkCue: 'Breathe out slowly.',
    orbGradient: 'from-rose-500 via-amber-600 to-orange-700',
    ringColor: '#fb7185',
    glowColor: 'rgba(244, 63, 94, 0.45)',
    haloColor: 'rgba(244, 63, 94, 0.22)',
    targetScale: 0.86,
  },
};

const FLOATING_MOTES = [
  { id: 1, left: '14%', top: '76%', size: 5, delay: 0, dur: 5.2 },
  { id: 2, left: '26%', top: '84%', size: 4, delay: 1.1, dur: 6.0 },
  { id: 3, left: '42%', top: '80%', size: 6, delay: 0.5, dur: 5.6 },
  { id: 4, left: '62%', top: '86%', size: 4, delay: 1.8, dur: 5.4 },
  { id: 5, left: '78%', top: '78%', size: 5, delay: 0.9, dur: 6.2 },
  { id: 6, left: '86%', top: '68%', size: 3, delay: 2.2, dur: 4.8 },
];

const BreathingExercise = ({ onComplete, onClose, onPhaseSpeak, onStopAudio, onHoverSound, onClickSound, onCloseSound }) => {
  const [phase, setPhase] = useState('inhale'); // inhale, hold, exhale
  const [count, setCount] = useState(PHASE_DURATION);
  const [cycle, setCycle] = useState(0);
  const [isActive, setIsActive] = useState(false);

  const lastSpokenKeyRef = useRef('');
  const onPhaseSpeakRef = useRef(onPhaseSpeak);
  onPhaseSpeakRef.current = onPhaseSpeak;

  // Speak Monk's wise Indian voice cue whenever meditation starts or enters a new breath phase
  useEffect(() => {
    if (!isActive) {
      lastSpokenKeyRef.current = '';
      return;
    }
    const key = `${cycle}-${phase}`;
    if (lastSpokenKeyRef.current !== key) {
      lastSpokenKeyRef.current = key;
      const cue = PHASE_CONFIG[phase]?.monkCue;
      if (cue && onPhaseSpeakRef.current) {
        onPhaseSpeakRef.current(cue);
      }
    }
  }, [isActive, phase, cycle]);

  // Breathing timer
  useEffect(() => {
    if (!isActive) return;

    const timer = setInterval(() => {
      setCount((prev) => {
        if (prev > 1) return prev - 1;

        if (phase === 'inhale') {
          setPhase('hold');
          return PHASE_DURATION;
        } else if (phase === 'hold') {
          setPhase('exhale');
          return PHASE_DURATION;
        } else {
          const newCycle = cycle + 1;
          setCycle(newCycle);

          if (newCycle >= TOTAL_CYCLES) {
            setIsActive(false);
            setTimeout(() => onComplete?.(), 450);
            return 0;
          }

          setPhase('inhale');
          return PHASE_DURATION;
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, phase, cycle, onComplete]);

  const handleToggleActive = () => {
    onClickSound?.();
    if (isActive) {
      setIsActive(false);
      onStopAudio?.();
    } else {
      setIsActive(true);
    }
  };

  const handleClose = () => {
    onCloseSound?.();
    setIsActive(false);
    onStopAudio?.();
    onClose?.();
  };

  const currentCfg = PHASE_CONFIG[phase] || PHASE_CONFIG.inhale;
  const circleRadius = 92;
  const circumference = 2 * Math.PI * circleRadius;
  const progressFraction = isActive
    ? Math.max(0, Math.min(1, (PHASE_DURATION - count + 1) / PHASE_DURATION))
    : 0;
  const strokeDashoffset = circumference * (1 - progressFraction);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4"
      onClick={handleClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 18, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.9, y: 18, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-md w-full overflow-hidden rounded-2xl border-2 border-amber-400/80 bg-gradient-to-b from-[#240b0b] via-[#341010] to-[#1c0707] p-7 text-center shadow-[0_0_65px_rgba(245,158,11,0.32),inset_0_0_40px_rgba(245,158,11,0.08)]"
      >
        {/* Ornate Inner Temple Frame */}
        <div className="pointer-events-none absolute inset-2 rounded-xl border border-amber-400/25" />

        {/* Corner Filigree Accents */}
        <div className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-amber-400/70 rounded-tl-sm" />
        <div className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-amber-400/70 rounded-tr-sm" />
        <div className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-amber-400/70 rounded-bl-sm" />
        <div className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-amber-400/70 rounded-br-sm" />

        {/* Ambient Floating Golden Light Motes */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {FLOATING_MOTES.map((mote) => (
            <motion.span
              key={mote.id}
              style={{
                left: mote.left,
                top: mote.top,
                width: mote.size,
                height: mote.size,
              }}
              animate={{
                y: [0, -140, -240],
                opacity: [0, 0.75, 0],
                scale: [0.6, 1.2, 0.4],
              }}
              transition={{
                duration: mote.dur,
                delay: mote.delay,
                repeat: Infinity,
                ease: 'easeOut',
              }}
              className="absolute rounded-full bg-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.9)]"
            />
          ))}
        </div>

        {/* Close Button */}
        <button
          onMouseEnter={() => onHoverSound?.()}
          onClick={handleClose}
          aria-label="Close meditation"
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-lg bg-[#1a0707]/90 border border-amber-400/40 hover:border-amber-300 hover:bg-[#3a1212] text-amber-300/80 hover:text-amber-200 flex items-center justify-center transition"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="relative z-10 mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-bold uppercase tracking-widest mb-2">
            <Sparkles className="w-3 h-3" />
            Temple Sanctuary · Floor 2
          </div>
          <h2 className="text-amber-300 font-extrabold text-xl tracking-wider uppercase drop-shadow-[0_2px_10px_rgba(245,158,11,0.35)]">
            Meditative Breathing
          </h2>
          <p className="text-amber-100/75 text-xs mt-1 leading-relaxed">
            Follow the Monk&apos;s calm voice through {TOTAL_CYCLES} peaceful cycles.
          </p>
        </div>

        {/* Phase Stepper Pills */}
        <div className="relative z-10 flex items-center justify-center gap-2 mb-5">
          {(['inhale', 'hold', 'exhale']).map((p) => {
            const active = isActive && phase === p;
            return (
              <div
                key={p}
                className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border transition-all duration-300 ${
                  active
                    ? 'bg-amber-400/25 border-amber-300 text-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.4)] scale-105'
                    : 'bg-[#1a0808]/70 border-amber-500/20 text-amber-200/45'
                }`}
              >
                {p} · {PHASE_DURATION}s
              </div>
            );
          })}
        </div>

        {/* Animated Concentric Lotus / Mandala Breath Orb */}
        <div className="relative z-10 flex items-center justify-center my-2 h-60">
          {/* Outer Rotating Sacred Mandala Halo */}
          <motion.div
            animate={{
              rotate: 360,
              scale: isActive ? (phase === 'exhale' ? 0.92 : 1.16) : 1.0,
              opacity: isActive ? 0.65 : 0.25,
            }}
            transition={{
              rotate: { duration: 28, repeat: Infinity, ease: 'linear' },
              scale: { duration: isActive ? (phase === 'hold' ? 0.6 : 3.8) : 0.8, ease: 'easeInOut' },
              opacity: { duration: 0.6 },
            }}
            className="absolute w-52 h-52 rounded-full border border-dashed border-amber-400/45"
            style={{
              boxShadow: `0 0 42px ${currentCfg.haloColor}`,
            }}
          />

          {/* Soft Rippling Aura Wave */}
          <motion.div
            animate={
              isActive
                ? {
                    scale: phase === 'inhale' ? [0.95, 1.38] : phase === 'hold' ? [1.28, 1.34, 1.28] : [1.32, 0.9],
                    opacity: phase === 'hold' ? [0.35, 0.5, 0.35] : [0.45, 0.12],
                  }
                : { scale: 1, opacity: 0.16 }
            }
            transition={{
              duration: phase === 'hold' ? 2 : 3.8,
              repeat: phase === 'hold' ? Infinity : 0,
              ease: 'easeInOut',
            }}
            className="absolute w-44 h-44 rounded-full pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${currentCfg.glowColor} 0%, transparent 72%)`,
            }}
          />

          {/* SVG Circular Countdown Ring */}
          <svg
            className="absolute w-52 h-52 -rotate-90 pointer-events-none"
            viewBox="0 0 200 200"
          >
            <circle
              cx="100"
              cy="100"
              r={circleRadius}
              fill="none"
              stroke="rgba(251, 191, 36, 0.14)"
              strokeWidth="4"
            />
            <motion.circle
              cx="100"
              cy="100"
              r={circleRadius}
              fill="none"
              stroke={currentCfg.ringColor}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.85, ease: 'easeInOut' }}
              style={{
                filter: `drop-shadow(0 0 8px ${currentCfg.ringColor})`,
              }}
            />
          </svg>

          {/* Core Expanding / Contracting Luminous Orb */}
          <motion.div
            animate={{
              scale: isActive ? currentCfg.targetScale : 1,
              boxShadow: isActive
                ? `0 0 42px ${currentCfg.glowColor}, inset 0 0 24px rgba(255,255,255,0.28)`
                : '0 0 22px rgba(245,158,11,0.3), inset 0 0 16px rgba(255,255,255,0.18)',
            }}
            transition={{
              scale: {
                duration: isActive ? (phase === 'hold' ? 0.5 : 3.7) : 0.6,
                ease: 'easeInOut',
              },
              boxShadow: { duration: 0.6 },
            }}
            className={`relative w-36 h-36 rounded-full bg-gradient-to-br ${currentCfg.orbGradient} flex flex-col items-center justify-center border border-amber-200/45`}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${phase}-${isActive}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
                className="text-center px-2"
              >
                <p className="text-white/95 text-xs font-extrabold uppercase tracking-widest drop-shadow">
                  {isActive ? currentCfg.label : 'Ready'}
                </p>
                <p className="text-white text-5xl font-black leading-none mt-1 drop-shadow-[0_3px_10px_rgba(0,0,0,0.35)]">
                  {count}
                </p>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Gentle Calming Subtitle + Monk Voice Indicator */}
        <div className="relative z-10 min-h-[42px] mb-4 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={isActive ? phase : 'idle'}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="text-amber-100/90 text-xs font-medium"
            >
              {isActive ? currentCfg.subtitle : 'Press Begin Meditation to breathe with the Monk.'}
            </motion.p>
          </AnimatePresence>
          {isActive && (
            <span className="mt-1.5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300/90 animate-pulse">
              <Volume2 className="w-3 h-3" />
              Monk&apos;s Voice Guiding
            </span>
          )}
        </div>

        {/* Cycle Progress Tracker */}
        <div className="relative z-10 mb-5 rounded-xl bg-[#180707]/85 border border-amber-500/25 px-4 py-3">
          <div className="flex items-center justify-center gap-3 mb-2">
            {[0, 1, 2].map((i) => {
              const completed = i < cycle;
              const current = i === cycle && isActive;
              return (
                <div key={i} className="flex items-center gap-2">
                  <motion.div
                    animate={current ? { scale: [1, 1.25, 1] } : { scale: 1 }}
                    transition={current ? { duration: 1.6, repeat: Infinity } : {}}
                    className={`w-4 h-4 rounded-full border-2 transition-all duration-300 ${
                      completed
                        ? 'bg-amber-400 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                        : current
                        ? 'bg-amber-500/40 border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                        : 'bg-[#2a0e0e] border-amber-500/40'
                    }`}
                  />
                  {i < TOTAL_CYCLES - 1 && (
                    <div
                      className={`w-8 h-0.5 rounded-full transition-colors duration-300 ${
                        completed ? 'bg-amber-400' : 'bg-amber-500/20'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-center text-amber-200/80 text-[11px] font-bold uppercase tracking-widest">
            Cycle {Math.min(cycle + 1, TOTAL_CYCLES)} of {TOTAL_CYCLES}
          </p>
        </div>

        {/* Control Button */}
        <motion.button
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.985 }}
          onMouseEnter={() => onHoverSound?.()}
          onClick={handleToggleActive}
          className={`relative z-10 w-full py-3.5 rounded-xl font-extrabold text-xs tracking-widest uppercase transition-all duration-200 border-2 flex items-center justify-center gap-2 ${
            isActive
              ? 'bg-gradient-to-r from-[#5a1c1c] to-[#742222] hover:from-[#6d2222] hover:to-[#8a2929] border-rose-400/80 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.28)]'
              : 'bg-gradient-to-r from-amber-600 via-amber-500 to-orange-500 hover:from-amber-500 hover:to-orange-400 border-amber-300 text-[#230909] shadow-[0_0_24px_rgba(245,158,11,0.4)]'
          }`}
        >
          {isActive ? (
            <>
              <Pause className="w-4 h-4" />
              Pause Meditation
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              {cycle > 0 ? 'Resume Meditation' : 'Begin Meditation'}
            </>
          )}
        </motion.button>
      </motion.div>
    </motion.div>
  );
};

export default BreathingExercise;
