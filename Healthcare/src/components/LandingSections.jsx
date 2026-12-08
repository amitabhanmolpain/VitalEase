import { useEffect, useRef, useState } from "react";
import {
  Star,
  Music,
  BookOpen,
  MessageCircle,
  Moon,
  PhoneCall,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Plus,
  Minus,
} from "lucide-react";
import styles from "../style";

const RIBBON_WORDS = ["Breathe", "Ground", "Reflect", "Rest", "Play"];

const HOW_IT_WORKS = [
  {
    step: "1. Check in",
    body: "Tell Mira how you feel—or tap an arrival mood—and she gently points you toward the right door.",
  },
  {
    step: "2. Play and practise",
    body: "Short, calm sessions weave breathing, thought reframing, and grounding skills naturally into play.",
  },
  {
    step: "3. Grow at your pace",
    body: "Earn calm XP, tend your Growing Tree one tiny step at a time, and return whenever you need rest.",
  },
];

const PALACE_STEPS = [
  {
    title: "Walk",
    body: "Explore a quiet pixel palace at your own pace. Nothing chases you and there are no countdowns.",
    bg: "bg-[#D5C7FF]",
  },
  {
    title: "Talk",
    body: "Mira greets you at the lobby desk, listens first, and helps you pick a room that fits your mood.",
    bg: "bg-[#FDD0DC]",
  },
  {
    title: "Play",
    body: "Step into Sanctuary Suites, Clarity Strike, or The Growing Tree for one small, calming exercise.",
    bg: "bg-[#6BE8B9]",
  },
];

const SAFE_FEATURES = [
  {
    title: "Calm points & streaks",
    body: "Every reflection and mini-game builds gentle progress—with zero punishment if you miss a day.",
    icon: Star,
    iconBg: "bg-[#F9C82E]",
  },
  {
    title: "Magical Radio",
    body: "Share your mood in words or one tap and listen to soft, royalty-free ambient music while you rest.",
    icon: Music,
    iconBg: "bg-[#BCE0FD]",
  },
  {
    title: "Mood journal",
    body: "Unload heavy thoughts privately with gentle reflection prompts inside your dashboard.",
    icon: BookOpen,
    iconBg: "bg-[#D5C7FF]",
  },
  {
    title: "Talk to kind guides",
    body: "Type freely or tap a simple choice with Mira, the Monk, or the Saint. They never judge or rush.",
    icon: MessageCircle,
    iconBg: "bg-[#FDD0DC]",
  },
  {
    title: "No game over",
    body: "No harsh timers, fail screens, or punishing scores. Step out of any room anytime with Esc.",
    icon: Moon,
    iconBg: "bg-[#6BE8B9]",
  },
  {
    title: "Help is always one tap away",
    body: "The Need help now? button stays within reach, connecting you to real 24/7 crisis support.",
    icon: PhoneCall,
    iconBg: "bg-[#FF85A6]",
  },
];

const RADIO_PRESETS = [
  {
    mood: "Tired",
    track: "Slow Rain & Warm Pads",
    chipBg: "bg-[#BCE0FD]",
    notes: [220.0, 261.63, 329.63, 392.0],
    wave: "sine",
  },
  {
    mood: "Anxious",
    track: "Quiet Temple Drone",
    chipBg: "bg-[#D5C7FF]",
    notes: [196.0, 246.94, 293.66, 392.0],
    wave: "sine",
  },
  {
    mood: "Angry",
    track: "Cool Night Wind",
    chipBg: "bg-[#FFC19E]",
    notes: [174.61, 220.0, 261.63, 349.23],
    wave: "triangle",
  },
  {
    mood: "Focus",
    track: "Soft Lantern Chimes",
    chipBg: "bg-[#6BE8B9]",
    notes: [261.63, 293.66, 329.63, 440.0],
    wave: "sine",
  },
];

const CALM_PRINCIPLES = [
  {
    title: "Never rushed",
    body: "No timers or countdowns. Every room and guide waits quietly for you.",
  },
  {
    title: "Never shamed",
    body: "No fail screens or guilt trips. A rough day is simply another day.",
  },
  {
    title: "Always optional",
    body: "Skip, pause, mute, or step out of any space whenever you feel like it.",
  },
  {
    title: "People first",
    body: "When self-help isn't enough, we point clearly to real human care.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Is VitalEase therapy?",
    a: "No. VitalEase offers emotional support and self-help tools through gentle play. It does not diagnose or treat medical conditions, and it is not a substitute for professional mental health care.",
  },
  {
    q: "Which room or game should I choose?",
    a: "Not sure where to begin? Step into Sanctuary Suites and tell Mira how you are arriving—she will suggest a door for burnout, anxiety, anger, or heavy thoughts. You can switch rooms anytime.",
  },
  {
    q: "How long does a session take?",
    a: "Each exercise is short and self-paced. You can stop in for two minutes of breathing or music, or stay longer exploring the palace, Clarity Strike, and The Growing Tree.",
  },
  {
    q: "What if I am in crisis?",
    a: "Please reach out to a real person right away. In India, call Tele-MANAS at 14416 (free, confidential, 24/7) or contact your local emergency services. The Need help now? button is always available at the top of the site.",
  },
  {
    q: "Who are the guides?",
    a: "Mira welcomes you at the lobby desk, the Monk guides slow breathing in the Sacred Temple, the Saint helps you reflect on heavy thoughts, and the Magical Radio tunes calming music to your mood.",
  },
];

export const CalmRibbon = () => (
  <div className="w-full bg-[#6847FF] border-b-[3px] border-[#131126] py-3.5 px-4">
    <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-white font-pixel-title text-[11px] sm:text-xs tracking-wide">
      {RIBBON_WORDS.map((word, idx) => (
        <span key={word} className="inline-flex items-center gap-6">
          <span>{word}</span>
          {idx < RIBBON_WORDS.length - 1 && (
            <span className="text-[#6BE8B9]" aria-hidden="true">
              ◆
            </span>
          )}
        </span>
      ))}
    </div>
  </div>
);

export const WhyAndPalaceSection = () => (
  <div className={`bg-[#E2F4EC] border-b-[3px] border-[#131126] ${styles.paddingX} ${styles.flexCenter}`}>
    <div className={`${styles.boxWidth} py-20 md:py-28 space-y-20 md:space-y-24`}>
      {/* Why games help */}
      <section id="Features">
        <div className="mb-10 max-w-2xl">
          <h2 className="font-pixel-title text-[22px] sm:text-[28px] leading-[1.4] text-[#131126]">
            Why games help
          </h2>
          <p className="font-retro-mono text-xs sm:text-[14px] leading-relaxed text-[#24213A] mt-3.5">
            Play makes it easier to start. Breathing, grounding and reflection are woven into the world, so practising feels like exploring.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 sm:p-7"
            >
              <h3 className="font-retro-mono font-bold text-base text-[#131126] mb-2.5">
                {item.step}
              </h3>
              <p className="font-retro-mono text-xs sm:text-[13px] leading-relaxed text-[#24213A]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* A peek inside the palace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7">
          <div className="border-[3px] border-[#131126] shadow-[7px_7px_0_#131126] rounded-xl overflow-hidden bg-[#131126]">
            <img
              src="/landing/mira-lobby.jpg"
              alt="Mira greeting seekers in the Building Lobby"
              className="w-full h-[250px] sm:h-[340px] object-cover object-center block"
            />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-pixel-title text-[22px] sm:text-[26px] leading-[1.45] text-[#131126] mb-5">
            A peek inside the palace
          </h2>

          {PALACE_STEPS.map((step) => (
            <div
              key={step.title}
              className={`${step.bg} border-[3px] border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-5`}
            >
              <h3 className="font-retro-mono font-bold text-sm sm:text-[15px] text-[#131126] mb-1">
                {step.title}
              </h3>
              <p className="font-retro-mono text-xs sm:text-[13px] leading-relaxed text-[#1E1B33]">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  </div>
);

export const SafeAndRadioSection = () => {
  const [presetIdx, setPresetIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(34);
  const audioCtxRef = useRef(null);
  const intervalRef = useRef(null);
  const progressRef = useRef(null);

  const activePreset = RADIO_PRESETS[presetIdx];

  const stopAudio = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (progressRef.current) {
      clearInterval(progressRef.current);
      progressRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsPlaying(false);
  };

  const startAudio = (preset) => {
    stopAudio();
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const playChordNote = () => {
        if (!audioCtxRef.current || audioCtxRef.current.state === "closed") return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = preset.wave;
        const note = preset.notes[Math.floor(Math.random() * preset.notes.length)];
        osc.frequency.value = note;

        filter.type = "lowpass";
        filter.frequency.value = 560;

        const now = ctx.currentTime;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.9);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 3.5);
      };

      playChordNote();
      intervalRef.current = setInterval(playChordNote, 2400);
      progressRef.current = setInterval(() => {
        setProgress((prev) => (prev >= 96 ? 12 : prev + 3));
      }, 600);
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  useEffect(() => {
    return () => stopAudio();
  }, []);

  const handleSelectPreset = (idx) => {
    setPresetIdx(idx);
    if (isPlaying) {
      startAudio(RADIO_PRESETS[idx]);
    }
  };

  const handlePrevPreset = () => {
    const next = (presetIdx - 1 + RADIO_PRESETS.length) % RADIO_PRESETS.length;
    handleSelectPreset(next);
  };

  const handleNextPreset = () => {
    const next = (presetIdx + 1) % RADIO_PRESETS.length;
    handleSelectPreset(next);
  };

  return (
    <>
      {/* Built to feel safe */}
      <div className={`bg-white border-b-[3px] border-[#131126] ${styles.paddingX} ${styles.flexCenter}`}>
        <div className={`${styles.boxWidth} py-20 md:py-28`}>
          <div className="mb-12 max-w-2xl">
            <h2 className="font-pixel-title text-[22px] sm:text-[28px] leading-[1.4] text-[#131126]">
              Built to feel safe
            </h2>
            <p className="font-retro-mono text-xs sm:text-[14px] text-[#24213A] mt-3.5">
              Everything inside is designed to lower the pressure, not raise it.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SAFE_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-[#E2F4EC] border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6 flex flex-col justify-start"
                >
                  <div
                    className={`w-11 h-11 rounded-lg ${feat.iconBg} border-2 border-[#131126] shadow-[2px_2px_0_#131126] flex items-center justify-center mb-4`}
                  >
                    <Icon size={20} className="text-[#131126]" strokeWidth={2.25} />
                  </div>
                  <h3 className="font-retro-mono font-bold text-[15px] text-[#131126] mb-2">
                    {feat.title}
                  </h3>
                  <p className="font-retro-mono text-xs sm:text-[13px] leading-relaxed text-[#24213A]">
                    {feat.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Magical Radio Preview Band */}
      <div className={`bg-[#BCE0FD] border-b-[3px] border-[#131126] ${styles.paddingX} ${styles.flexCenter}`}>
        <div className={`${styles.boxWidth} py-20 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center`}>
          <div className="lg:col-span-6">
            <span className="inline-block px-3 py-1 bg-[#131126] text-white font-retro-mono font-bold text-xs rounded-md mb-4">
              Magical Radio
            </span>
            <h2 className="font-pixel-title text-[22px] sm:text-[28px] leading-[1.45] text-[#131126]">
              Music that listens to your mood
            </h2>
            <p className="font-retro-mono text-xs sm:text-[14px] leading-relaxed text-[#1D283A] mt-4 max-w-lg">
              Tell the radio how you feel and it tunes itself. Try a gentle ambient sound preview right here—or explore the full AI Magical Radio inside the Palace Suite.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-white border-[3px] border-[#131126] shadow-[7px_7px_0_#131126] rounded-xl p-6 sm:p-7">
              <p className="font-retro-mono font-bold text-[11px] uppercase tracking-wider text-[#5B5675]">
                {isPlaying ? "Now Playing Preview" : "Tap Play for a Quiet Sample"}
              </p>
              <h3 className="font-retro-mono font-bold text-lg text-[#131126] mt-1 mb-4">
                {activePreset.track}
              </h3>

              {/* Progress Track */}
              <div className="w-full h-3.5 bg-[#EFF4FA] border-2 border-[#131126] rounded-full overflow-hidden mb-5">
                <div
                  className="h-full bg-[#6847FF] transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>

              {/* Mood Selector Pills */}
              <div className="flex flex-wrap gap-2.5 mb-5">
                {RADIO_PRESETS.map((preset, idx) => {
                  const selected = idx === presetIdx;
                  return (
                    <button
                      key={preset.mood}
                      type="button"
                      onClick={() => handleSelectPreset(idx)}
                      className={`px-3.5 py-2 rounded-lg border-2 border-[#131126] font-retro-mono text-xs text-[#131126] transition ${
                        preset.chipBg
                      } ${
                        selected
                          ? "font-bold ring-2 ring-[#6847FF] shadow-[3px_3px_0_#131126]"
                          : "shadow-[2px_2px_0_#131126]"
                      }`}
                    >
                      {preset.mood}
                    </button>
                  );
                })}
              </div>

              {/* Transport Controls */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrevPreset}
                  aria-label="Previous mood preset"
                  className="p-3 bg-white hover:bg-[#F3FAF7] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg text-[#131126] transition"
                >
                  <SkipBack size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => (isPlaying ? stopAudio() : startAudio(activePreset))}
                  aria-label={isPlaying ? "Pause radio sample" : "Play radio sample"}
                  className="p-3 px-5 bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg text-white font-retro-mono font-bold text-xs inline-flex items-center gap-2 transition"
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                  <span>{isPlaying ? "Pause" : "Listen"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextPreset}
                  aria-label="Next mood preset"
                  className="p-3 bg-white hover:bg-[#F3FAF7] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-lg text-[#131126] transition"
                >
                  <SkipForward size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export const CareAndFaqSection = () => {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <>
      {/* Care that knows its limits */}
      <div className={`bg-[#FDD0DC] border-t-[3px] border-b-[3px] border-[#131126] ${styles.paddingX} ${styles.flexCenter}`}>
        <div className={`${styles.boxWidth} py-16 md:py-20 flex flex-col md:flex-row items-start md:items-center justify-between gap-8`}>
          <div className="max-w-2xl">
            <h2 className="font-pixel-title text-[20px] sm:text-[26px] leading-[1.45] text-[#131126] mb-3.5">
              Care that knows its limits
            </h2>
            <p className="font-retro-mono text-xs sm:text-[14px] leading-relaxed text-[#241B2F]">
              VitalEase is self-help through gentle play. It is not therapy and cannot replace a doctor or counsellor. If you feel unsafe or in crisis, please talk to a person right now—Tele-MANAS is a free, 24/7 government helpline.
            </p>
          </div>

          <a
            href="tel:14416"
            className="shrink-0 px-7 py-4 bg-[#131126] hover:bg-[#231f42] text-white border-2 border-[#131126] shadow-[4px_4px_0_#6847FF] rounded-lg font-retro-mono font-bold text-sm inline-flex items-center gap-2.5 transition"
          >
            <PhoneCall size={18} />
            <span>Call 14416</span>
          </a>
        </div>
      </div>

      {/* How we design for calm */}
      <div className={`bg-[#D5C7FF] border-b-[3px] border-[#131126] ${styles.paddingX} ${styles.flexCenter}`}>
        <div className={`${styles.boxWidth} py-20 md:py-24`}>
          <h2 className="font-pixel-title text-[22px] sm:text-[26px] leading-[1.4] text-[#131126] mb-10">
            How we design for calm
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CALM_PRINCIPLES.map((item) => (
              <div
                key={item.title}
                className="bg-white border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-xl p-6"
              >
                <h3 className="font-retro-mono font-bold text-[15px] text-[#131126] mb-2">
                  {item.title}
                </h3>
                <p className="font-retro-mono text-xs sm:text-[13px] leading-relaxed text-[#24213A]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Questions, answered (FAQ) */}
      <div id="FAQ" className={`bg-[#E2F4EC] ${styles.paddingX} ${styles.flexCenter}`}>
        <div className={`${styles.boxWidth} py-20 md:py-28`}>
          <div className="max-w-3xl mx-auto">
            <h2 className="font-pixel-title text-[22px] sm:text-[28px] leading-[1.4] text-[#131126] mb-10">
              Questions, answered
            </h2>

            <div className="space-y-4">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div
                    key={item.q}
                    className="bg-white border-[3px] border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F6FBF8] transition"
                    >
                      <span className="font-retro-mono font-bold text-xs sm:text-sm text-[#131126]">
                        {item.q}
                      </span>
                      <span className="w-7 h-7 rounded-md bg-[#E2F4EC] border-2 border-[#131126] flex items-center justify-center shrink-0 text-[#131126]">
                        {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 pt-1 border-t-2 border-[#131126]/10 font-retro-mono text-xs sm:text-[13px] leading-relaxed text-[#24213A]">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
