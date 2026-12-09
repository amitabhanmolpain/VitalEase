import { useState, useEffect, useRef, useCallback } from "react";
import {
  ArrowLeft,
  Send,
  Leaf,
  RefreshCw,
  AlertCircle,
  Mic,
  Square,
  Droplets,
  Sparkles,
  Volume2,
  VolumeX,
  Check,
  Feather,
  Plus,
  Wind,
  RotateCcw,
  Sprout,
  Flower2,
  Music,
  Play,
  Pause,
} from "lucide-react";
import { growingTreeAPI } from "../../services/growingTreeApi";
import { statsAPI } from "../../services/statsApi";
import GrowingTree3DCanvas from "./GrowingTree3DCanvas";
import SanctuaryBackdropCanvas from "./SanctuaryBackdropCanvas";
import { sanctuaryMusic, SANCTUARY_TRACKS } from "./sanctuaryMusicEngine";

// ─── Sound Engine (Web Audio API — respects soundEnabled) ─────────────────────
const createAudioCtx = () => new (window.AudioContext || window.webkitAudioContext)();

const playGrowthSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = createAudioCtx();
    const play = (freq, start, dur, type = "sine", gain = 0.15) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g);
      g.connect(ctx.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, ctx.currentTime + start + dur * 0.65);
      g.gain.setValueAtTime(0, ctx.currentTime + start);
      g.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    };
    play(523.25, 0, 0.38, "triangle", 0.13);
    play(659.25, 0.1, 0.38, "triangle", 0.11);
    play(783.99, 0.2, 0.45, "triangle", 0.12);
    play(987.77, 0.3, 0.52, "triangle", 0.11);
    play(1046.5, 0.42, 0.65, "sine", 0.13);
  } catch {
    // Ignore Web Audio restriction errors
  }
};

const playStageUpSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = createAudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g);
      g.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.09);
      g.gain.setValueAtTime(0, ctx.currentTime + idx * 0.09);
      g.gain.linearRampToValueAtTime(0.16, ctx.currentTime + idx * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.09 + 0.5);
      osc.start(ctx.currentTime + idx * 0.09);
      osc.stop(ctx.currentTime + idx * 0.09 + 0.55);
    });
  } catch {
    // Ignore Web Audio restriction errors
  }
};

const playTaskGeneratedSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = createAudioCtx();
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g);
      g.connect(ctx.destination);
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.07);
      g.gain.setValueAtTime(0, ctx.currentTime + i * 0.07);
      g.gain.linearRampToValueAtTime(0.12, ctx.currentTime + i * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.07 + 0.32);
      osc.start(ctx.currentTime + i * 0.07);
      osc.stop(ctx.currentTime + i * 0.07 + 0.36);
    });
  } catch {
    // Ignore Web Audio restriction errors
  }
};

const playWaterDropSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = createAudioCtx();
    [0, 0.09].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g);
      g.connect(ctx.destination);
      osc.type = "sine";
      const base = idx === 0 ? 620 : 780;
      osc.frequency.setValueAtTime(base, ctx.currentTime + offset);
      osc.frequency.exponentialRampToValueAtTime(base * 2.1, ctx.currentTime + offset + 0.08);
      g.gain.setValueAtTime(0.13, ctx.currentTime + offset);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.09);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.1);
    });
  } catch {
    // Ignore Web Audio restriction errors
  }
};

const playClickSound = (enabled = true) => {
  if (!enabled) return;
  try {
    const ctx = createAudioCtx();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.connect(g);
    g.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(360, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.04);
    g.gain.setValueAtTime(0.1, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.05);
  } catch {
    // Ignore Web Audio restriction errors
  }
};

// ─── 6 Evolutionary 3D Tree Stages ────────────────────────────────────────────
const STAGES = [
  { min: 0, max: 15, short: "Seed", label: "Seedling", desc: "A tender 3D sprout emerging from your floating zen island." },
  { min: 16, max: 35, short: "Sprout", label: "Sapling", desc: "Young wooden branches and fresh emerald leaves reaching skyward." },
  { min: 36, max: 55, short: "Young", label: "Young Tree", desc: "Flared roots grip the moss as layered 3D boughs take shape." },
  { min: 56, max: 75, short: "Canopy", label: "Fuller Tree", desc: "A wide, rustling emerald canopy swaying gently in the breeze." },
  { min: 76, max: 95, short: "Strong", label: "Tall & Strong", desc: "Deeply rooted and resilient—blossom buds glowing across the crown." },
  { min: 96, max: 100, short: "Bloom", label: "Full Bloom", desc: "Sakura blossoms, golden spirit fruit, and drifting petals." },
];

const getStage = (growth) => {
  const clamped = Math.max(0, Math.min(100, growth || 0));
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (clamped >= STAGES[i].min) {
      const nextStage = STAGES[i + 1] || null;
      return { ...STAGES[i], index: i, nextStage };
    }
  }
  return { ...STAGES[0], index: 0, nextStage: STAGES[1] };
};

// ─── Mood Starter Chips & Contextual Offline Fallbacks ────────────────────────
const MOOD_CHIPS = [
  { id: "low", label: "Low energy today", prompt: "I feel really drained and low on energy today, even simple things feel heavy." },
  { id: "work", label: "Overwhelmed by work", prompt: "I am feeling overwhelmed with coursework and deadlines piling up." },
  { id: "anxious", label: "Anxious & restless", prompt: "My mind feels anxious and keeps racing from worry to worry." },
  { id: "sad", label: "Heavy / sad day", prompt: "Today feels emotionally heavy and tender, and I need gentle steps." },
  { id: "lonely", label: "Feeling disconnected", prompt: "I have been feeling lonely and disconnected from people around me." },
  { id: "reset", label: "Need a tiny reset", prompt: "I feel scattered and stuck, and just want a small calm reset." },
];

const GENTLE_MICRO_SWAPS = [
  "Drop your shoulders, unclench your jaw, and take 3 slow breaths",
  "Take three unhurried sips of cool water",
  "Place a hand over your chest and breathe gently for 20 seconds",
  "Rest your eyes on something calm across the room for 30 seconds",
  "Roll your shoulders back twice and stretch your fingers",
];

const buildClientFallbackTasks = (statement) => {
  const lower = (statement || "").toLowerCase();
  const crisisWords = ["suicide", "suicidal", "kill myself", "end my life", "self-harm", "self harm", "want to die", "cut myself"];
  if (crisisWords.some((w) => lower.includes(w))) {
    return {
      needs_human_support: true,
      message:
        "It sounds like you're carrying a lot of weight right now. Please know you're not alone—real human support is available 24/7. Call Tele-MANAS at 14416 (free in India), call or text 988 (US/Canada), or reach out to someone you trust right away.",
    };
  }
  if (lower.includes("work") || lower.includes("study") || lower.includes("course") || lower.includes("deadline") || lower.includes("exam")) {
    return {
      acknowledgment: "Heavy workloads can drain anyone—let's break today into tiny, breathable pieces.",
      tasks: [
        { id: `local_${Date.now()}_1`, text: "Unclench your jaw, drop your shoulders, and take 3 slow breaths", size: 1, completed: false },
        { id: `local_${Date.now()}_2`, text: "Drink a glass of water away from your screen", size: 1, completed: false },
        { id: `local_${Date.now()}_3`, text: "Clear one tiny spot on your desk or close three unused browser tabs", size: 2, completed: false },
        { id: `local_${Date.now()}_4`, text: "Do just 5 minutes on the smallest piece of one task, then pause", size: 3, completed: false },
      ],
    };
  }
  if (lower.includes("anxious") || lower.includes("worry") || lower.includes("racing") || lower.includes("panic")) {
    return {
      acknowledgment: "When your thoughts are racing, small physical anchors help your body feel safe again.",
      tasks: [
        { id: `local_${Date.now()}_1`, text: "Press both feet flat on the floor and notice 3 things you can see", size: 1, completed: false },
        { id: `local_${Date.now()}_2`, text: "Inhale gently for 4 counts and exhale slowly for 6 counts, three times", size: 1, completed: false },
        { id: `local_${Date.now()}_3`, text: "Splash cool water on your wrists or hold a warm mug", size: 2, completed: false },
        { id: `local_${Date.now()}_4`, text: "Write the loudest worry on paper so your mind does not have to carry it alone", size: 2, completed: false },
      ],
    };
  }
  return {
    acknowledgment: "Thank you for checking in honestly—today only needs gentle, pressure-free steps.",
    tasks: [
      { id: `local_${Date.now()}_1`, text: "Pause for 30 seconds and take three slow, unhurried breaths", size: 1, completed: false },
      { id: `local_${Date.now()}_2`, text: "Take a few sips of water and stretch your neck gently", size: 1, completed: false },
      { id: `local_${Date.now()}_3`, text: "Step near a window or fresh air for 2 quiet minutes", size: 2, completed: false },
      { id: `local_${Date.now()}_4`, text: "Do one small comforting thing for your body (a snack, warm tea, or tidy pillow)", size: 2, completed: false },
    ],
  };
};

// ─── Burst Particles for Task Watering ────────────────────────────────────────
const BURST_PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const angleRad = ((i * 20) * Math.PI) / 180;
  const dist = 62 + (i % 4) * 20;
  const tx = Math.round(Math.cos(angleRad) * dist);
  const ty = Math.round(Math.sin(angleRad) * dist - 26);
  const colors = ["#6BE8B9", "#F9C82E", "#FDD0DC", "#D5C7FF", "#BCE0FD"];
  return {
    id: i,
    tx: `${tx}px`,
    ty: `${ty}px`,
    size: 6 + (i % 3) * 3,
    color: colors[i % colors.length],
    delay: `${(i % 5) * 0.04}s`,
  };
});

const SIZE_META = {
  1: { label: "Tiny Step", gain: 10, bg: "bg-[#6BE8B9]" },
  2: { label: "Gentle Step", gain: 20, bg: "bg-[#BCE0FD]" },
  3: { label: "Steady Step", gain: 30, bg: "bg-[#D5C7FF]" },
};

// ─── Main Component ───────────────────────────────────────────────────────────
const GrowingTreeGame = ({ onExit }) => {
  const [treeState, setTreeState] = useState({
    tree_growth: 0,
    tasks: [],
    completed_tasks: [],
    remaining_tasks: [],
    current_mood: "",
    acknowledgment: "",
    needs_human_support: false,
    support_message: "",
  });
  const [loadingState, setLoadingState] = useState(true);
  const [statementInput, setStatementInput] = useState("");
  const [selectedChip, setSelectedChip] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState(null);
  const [softeningTaskId, setSofteningTaskId] = useState(null);
  const [justCompletedId, setJustCompletedId] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [isNewThreadMode, setIsNewThreadMode] = useState(false);
  const [apiError, setApiError] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Sanctuary Background Music Player state (auto-plays on entry)
  const [musicPlaying, setMusicPlaying] = useState(true);
  const [musicTrack, setMusicTrack] = useState(SANCTUARY_TRACKS[0].id);
  const [musicVolume, setMusicVolume] = useState(0.55);
  const [musicMenuOpen, setMusicMenuOpen] = useState(false);
  const userPausedMusicRef = useRef(false);

  // Custom tiny step state
  const [customStepText, setCustomStepText] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);

  // Guided Calm Breath state
  const [breathOpen, setBreathOpen] = useState(false);
  const [breathPhase, setBreathPhase] = useState("idle");
  const [breathSecondsLeft, setBreathSecondsLeft] = useState(12);
  const breathTimerRef = useRef(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [sttLoading, setSttLoading] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);

  // 3D Watering & Celebration state
  const [watering, setWatering] = useState(false);
  const [showBurst, setShowBurst] = useState(false);
  const [growthToast, setGrowthToast] = useState("");
  const [stageUpBanner, setStageUpBanner] = useState("");
  const prevStageIdxRef = useRef(0);

  useEffect(() => {
    loadTreeState();

    // Auto-start calming sanctuary music on entry
    sanctuaryMusic.setVolume(0.55);
    sanctuaryMusic.start(SANCTUARY_TRACKS[0].id);

    // If browser suspended Web Audio on a hard page reload, unlock seamlessly on first interaction
    const unlockAudio = () => {
      if (!userPausedMusicRef.current) {
        sanctuaryMusic.resumeIfNeeded();
      }
    };
    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      if (breathTimerRef.current) clearInterval(breathTimerRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      sanctuaryMusic.stop();
    };
  }, []);

  const handleToggleMusic = () => {
    if (musicPlaying) {
      userPausedMusicRef.current = true;
      sanctuaryMusic.stop();
      setMusicPlaying(false);
    } else {
      userPausedMusicRef.current = false;
      sanctuaryMusic.setVolume(musicVolume);
      sanctuaryMusic.start(musicTrack);
      setMusicPlaying(true);
    }
  };

  const handleSelectTrack = (trackId) => {
    setMusicTrack(trackId);
    sanctuaryMusic.setTrack(trackId);
    if (!musicPlaying) {
      userPausedMusicRef.current = false;
      sanctuaryMusic.setVolume(musicVolume);
      sanctuaryMusic.start(trackId);
      setMusicPlaying(true);
    }
  };

  const handleVolumeChange = (val) => {
    setMusicVolume(val);
    sanctuaryMusic.setVolume(val);
  };

  // Announce stage evolution when growth crosses a milestone
  useEffect(() => {
    const nextStageObj = getStage(treeState.tree_growth || 0);
    if (nextStageObj.index !== prevStageIdxRef.current) {
      const wasUpgrade = nextStageObj.index > prevStageIdxRef.current;
      prevStageIdxRef.current = nextStageObj.index;
      if (wasUpgrade && !loadingState) {
        playStageUpSound(soundEnabled);
        setStageUpBanner(`Evolved to ${nextStageObj.label}!`);
        setTimeout(() => setStageUpBanner(""), 4000);
      }
    }
  }, [treeState.tree_growth, loadingState, soundEnabled]);

  const triggerWaterAndGrowthFX = useCallback(
    (gainAmount) => {
      setWatering(true);
      setShowBurst(true);
      if (gainAmount > 0) {
        setGrowthToast(`+${gainAmount}% Growth!`);
      }
      playWaterDropSound(soundEnabled);
      setTimeout(() => playGrowthSound(soundEnabled), 110);

      setTimeout(() => setWatering(false), 1350);
      setTimeout(() => setShowBurst(false), 1350);
      setTimeout(() => setGrowthToast(""), 1850);
    },
    [soundEnabled]
  );

  const loadTreeState = async () => {
    setLoadingState(true);
    try {
      const data = await growingTreeAPI.getState();
      if (data) {
        const stg = getStage(data.tree_growth || 0);
        prevStageIdxRef.current = stg.index;
        setTreeState(data);
      }
    } catch {
      // Keep fresh seedling state if offline
    } finally {
      setLoadingState(false);
    }
  };

  const applyGeneratedPayload = (data) => {
    if (data.needs_human_support) {
      setTreeState((prev) => ({
        ...prev,
        needs_human_support: true,
        support_message: data.message,
        tasks: [],
        acknowledgment: "",
      }));
    } else {
      const tasks = (data.tasks || []).map((t, idx) => ({
        id: t.id || `task_${Date.now()}_${idx}`,
        text: t.text,
        size: Math.max(1, Math.min(3, Number(t.size) || 1)),
        completed: Boolean(t.completed),
        softened: Boolean(t.softened),
      }));
      setTreeState((prev) => ({
        ...prev,
        tasks,
        acknowledgment: data.acknowledgment || "Let's take today one small, steady step at a time.",
        needs_human_support: false,
        support_message: "",
      }));
      playTaskGeneratedSound(soundEnabled);
    }
    setStatementInput("");
    setSelectedChip("");
    setIsNewThreadMode(false);
  };

  const handleSubmitStatement = async (e) => {
    e.preventDefault();
    const trimmed = statementInput.trim();
    if (!trimmed || submitting) return;

    playClickSound(soundEnabled);
    setSubmitting(true);
    setApiError("");

    let accumulated = "";
    try {
      await growingTreeAPI.generateTasksStream(
        trimmed,
        isNewThreadMode,
        (chunk) => {
          accumulated += chunk;
        },
        () => {
          try {
            const parsed = JSON.parse(accumulated);
            applyGeneratedPayload(parsed);
          } catch {
            const fallback = buildClientFallbackTasks(trimmed);
            applyGeneratedPayload(fallback);
          }
        },
        () => {
          const fallback = buildClientFallbackTasks(trimmed);
          applyGeneratedPayload(fallback);
        }
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectChip = (chip) => {
    playClickSound(soundEnabled);
    setSelectedChip(chip.id);
    setStatementInput(chip.prompt);
    setApiError("");
  };

  // ─── Task Actions: Complete, Soften, Custom Add, Clear, Replant ─────────────
  const handleCompleteTask = async (taskId) => {
    const task = (treeState.tasks || []).find((t) => String(t.id) === String(taskId));
    if (!task || task.completed || completingTaskId) return;

    const taskSize = Math.max(1, Math.min(3, Number(task.size) || 1));
    const prevGrowth = treeState.tree_growth || 0;
    const expectedGain = Math.min(100, prevGrowth + taskSize * 10) - prevGrowth;

    setCompletingTaskId(taskId);
    setJustCompletedId(taskId);

    try {
      const isLocalOnly = String(taskId).startsWith("local_") || String(taskId).startsWith("custom_");
      if (!isLocalOnly) {
        const data = await growingTreeAPI.completeTask(taskId, taskSize);
        if (data && Array.isArray(data.tasks) && data.tasks.length > 0) {
          const actualGain = Math.max(0, (data.tree_growth || 0) - prevGrowth);
          setTreeState(data);
          triggerWaterAndGrowthFX(actualGain || expectedGain);
        } else {
          setTreeState((prev) => ({
            ...prev,
            tree_growth: Math.min(100, (prev.tree_growth || 0) + taskSize * 10),
            tasks: prev.tasks.map((t) => (String(t.id) === String(taskId) ? { ...t, completed: true } : t)),
          }));
          triggerWaterAndGrowthFX(expectedGain || taskSize * 10);
        }
      } else {
        growingTreeAPI.waterTree(taskSize * 10).catch(() => {});
        setTreeState((prev) => ({
          ...prev,
          tree_growth: Math.min(100, (prev.tree_growth || 0) + taskSize * 10),
          tasks: prev.tasks.map((t) => (String(t.id) === String(taskId) ? { ...t, completed: true } : t)),
        }));
        triggerWaterAndGrowthFX(expectedGain || taskSize * 10);
      }

      statsAPI
        .updateStats({
          game: "growingtree",
          win: true,
          xp: taskSize * 10,
          badges: [],
        })
        .catch(() => {});
    } catch {
      setTreeState((prev) => ({
        ...prev,
        tree_growth: Math.min(100, (prev.tree_growth || 0) + taskSize * 10),
        tasks: prev.tasks.map((t) => (String(t.id) === String(taskId) ? { ...t, completed: true } : t)),
      }));
      triggerWaterAndGrowthFX(expectedGain || taskSize * 10);
    } finally {
      setCompletingTaskId(null);
      setTimeout(() => setJustCompletedId(null), 900);
    }
  };

  const handleSoftenTask = async (taskId) => {
    if (softeningTaskId) return;
    playClickSound(soundEnabled);
    setSofteningTaskId(taskId);

    const existingTexts = new Set((treeState.tasks || []).map((t) => (t.text || "").toLowerCase()));
    const replacement =
      GENTLE_MICRO_SWAPS.find((c) => !existingTexts.has(c.toLowerCase())) || GENTLE_MICRO_SWAPS[0];

    try {
      const data = await growingTreeAPI.softenTask(taskId, replacement);
      if (data && Array.isArray(data.tasks) && data.tasks.length > 0) {
        setTreeState(data);
      } else {
        setTreeState((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            String(t.id) === String(taskId) ? { ...t, text: replacement, size: 1, softened: true } : t
          ),
        }));
      }
    } catch {
      setTreeState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          String(t.id) === String(taskId) ? { ...t, text: replacement, size: 1, softened: true } : t
        ),
      }));
    } finally {
      setSofteningTaskId(null);
    }
  };

  const handleAddCustomStep = (e) => {
    e.preventDefault();
    const trimmed = customStepText.trim();
    if (!trimmed) return;
    playClickSound(soundEnabled);
    const newTask = {
      id: `custom_${Date.now()}`,
      text: trimmed,
      size: 1,
      completed: false,
      isCustom: true,
    };
    setTreeState((prev) => ({
      ...prev,
      tasks: [...(prev.tasks || []), newTask],
    }));
    setCustomStepText("");
    setShowCustomInput(false);
  };

  const handleStartFreshConcern = async () => {
    playClickSound(soundEnabled);
    setIsNewThreadMode(true);
    setStatementInput("");
    setSelectedChip("");
    setTreeState((prev) => ({
      ...prev,
      tasks: [],
      acknowledgment: "",
      needs_human_support: false,
      support_message: "",
    }));
    growingTreeAPI.clearTasks().catch(() => {});
  };

  const handleReplant = async () => {
    if (resetting) return;
    const confirmed = window.confirm(
      "Plant a fresh 3D seedling back at 0% growth? Your current tree has done wonderful work."
    );
    if (!confirmed) return;

    playClickSound(soundEnabled);
    setResetting(true);
    try {
      await growingTreeAPI.resetTree();
    } catch {
      // Proceed locally even if offline
    }
    prevStageIdxRef.current = 0;
    setTreeState({
      tree_growth: 0,
      tasks: [],
      completed_tasks: [],
      remaining_tasks: [],
      current_mood: "",
      acknowledgment: "",
      needs_human_support: false,
      support_message: "",
    });
    setResetting(false);
  };

  // ─── Guided 12s Calm Breath Watering Ritual ─────────────────────────────────
  const startCalmBreath = () => {
    playClickSound(soundEnabled);
    setBreathOpen(true);
    setBreathPhase("inhale");
    setBreathSecondsLeft(12);
    if (breathTimerRef.current) clearInterval(breathTimerRef.current);

    let elapsed = 0;
    breathTimerRef.current = setInterval(() => {
      elapsed += 1;
      const remaining = Math.max(0, 12 - elapsed);
      setBreathSecondsLeft(remaining);

      if (elapsed < 4) {
        setBreathPhase("inhale");
      } else if (elapsed < 8) {
        setBreathPhase("hold");
      } else if (elapsed < 12) {
        setBreathPhase("exhale");
      } else {
        clearInterval(breathTimerRef.current);
        setBreathPhase("done");
        const prevGrowth = treeState.tree_growth || 0;
        const gain = Math.min(100, prevGrowth + 5) - prevGrowth;
        setTreeState((prev) => ({
          ...prev,
          tree_growth: Math.min(100, (prev.tree_growth || 0) + 5),
        }));
        triggerWaterAndGrowthFX(gain || 5);
        growingTreeAPI.waterTree(5).catch(() => {});
      }
    }, 1000);
  };

  const closeCalmBreath = () => {
    if (breathTimerRef.current) clearInterval(breathTimerRef.current);
    setBreathOpen(false);
    setBreathPhase("idle");
  };

  // ─── Voice Recording (Whisper STT) ──────────────────────────────────────────
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" });
        await handleTranscribe(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      playClickSound(soundEnabled);
      setIsRecording(true);
      setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch {
      setApiError("Could not access microphone. Please check browser permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    }
  };

  const handleTranscribe = async (audioBlob) => {
    try {
      setSttLoading(true);
      setApiError("");
      const result = await growingTreeAPI.transcribeAudio(audioBlob);
      if (result && result.text) {
        setStatementInput((prev) => (prev ? `${prev} ${result.text}` : result.text));
      } else {
        setApiError("No speech detected. Please try speaking a little closer to your mic.");
      }
    } catch (err) {
      setApiError(err.response?.data?.error || "Voice transcription is unavailable right now—feel free to type instead.");
    } finally {
      setSttLoading(false);
    }
  };

  // ─── Derived Progress Values ────────────────────────────────────────────────
  const growth = Math.max(0, Math.min(100, treeState.tree_growth || 0));
  const stage = getStage(growth);
  const tasks = treeState.tasks || [];
  const hasTasks = tasks.length > 0;
  const completedCount = tasks.filter((t) => t.completed).length;
  const allDone = hasTasks && completedCount === tasks.length;
  const isFullBloom = growth >= 100;
  const recommendedPendingId = tasks.find((t) => !t.completed)?.id;
  const pctToNextStage = stage.nextStage ? Math.max(0, stage.nextStage.min - growth) : 0;

  return (
    <div className="min-h-screen w-full text-[#131126] flex flex-col relative overflow-hidden bg-[#CFE9EE]">
      <style>{`
        @keyframes gt-burst-fly {
          0% { transform: translate(0, 0) scale(0.4); opacity: 1; }
          70% { opacity: 1; }
          100% { transform: translate(var(--tx), var(--ty)) scale(1.1); opacity: 0; }
        }
        @keyframes gt-float-toast {
          0% { transform: translate(-50%, 12px) scale(0.85); opacity: 0; }
          20% { transform: translate(-50%, 0) scale(1.05); opacity: 1; }
          80% { transform: translate(-50%, -14px) scale(1); opacity: 1; }
          100% { transform: translate(-50%, -26px) scale(0.95); opacity: 0; }
        }
        @keyframes gt-eq-bar {
          0%, 100% { transform: scaleY(0.35); }
          50% { transform: scaleY(1); }
        }
      `}</style>

      {/* ── REAL-TIME WEBGL ANIMATED NANO BANANA SANCTUARY BACKGROUND ── */}
      <SanctuaryBackdropCanvas />

      {/* ── Top Header Bar ── */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            playClickSound(soundEnabled);
            sanctuaryMusic.stop();
            onExit?.();
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/95 hover:bg-white border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-[#131126] transition active:translate-x-[1px] active:translate-y-[1px]"
        >
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Interactive Sanctuary Background Music Control */}
          <div className="relative">
            <div className="flex items-center rounded-xl border-2 border-[#131126] shadow-[3px_3px_0_#131126] overflow-hidden bg-white/95">
              <button
                type="button"
                onClick={handleToggleMusic}
                className={`flex items-center gap-2 px-3.5 py-2.5 font-retro-mono font-bold text-xs transition ${
                  musicPlaying
                    ? "bg-[#6BE8B9] hover:bg-[#57dca9] text-[#131126]"
                    : "bg-[#D5C7FF] hover:bg-[#c6b5fc] text-[#131126]"
                }`}
                title={musicPlaying ? "Pause sanctuary music" : "Play calming sanctuary music"}
              >
                {musicPlaying ? <Pause size={14} /> : <Play size={14} />}
                <span>{musicPlaying ? "Music On" : "Play Music"}</span>
                {musicPlaying && (
                  <span className="flex items-end gap-0.5 h-3 ml-0.5" aria-hidden="true">
                    <span className="w-0.5 h-full bg-[#131126] rounded-full origin-bottom" style={{ animation: "gt-eq-bar 0.7s ease-in-out infinite" }} />
                    <span className="w-0.5 h-full bg-[#131126] rounded-full origin-bottom" style={{ animation: "gt-eq-bar 0.55s ease-in-out 0.15s infinite" }} />
                    <span className="w-0.5 h-full bg-[#131126] rounded-full origin-bottom" style={{ animation: "gt-eq-bar 0.8s ease-in-out 0.3s infinite" }} />
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setMusicMenuOpen((prev) => !prev)}
                className="px-2.5 py-2.5 border-l-2 border-[#131126] bg-white hover:bg-[#F4FAF7] text-[#131126] transition"
                title="Choose sanctuary soundtrack & volume"
              >
                <Music size={14} />
              </button>
            </div>

            {musicMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-2xl p-4 z-40 space-y-3">
                <div className="flex items-center justify-between border-b-2 border-[#131126]/10 pb-2">
                  <span className="font-pixel-title text-[10px] text-[#131126]">Sanctuary Music</span>
                  <button
                    type="button"
                    onClick={() => setMusicMenuOpen(false)}
                    className="font-retro-mono text-[11px] font-bold text-[#6847FF] hover:underline"
                  >
                    Done
                  </button>
                </div>

                <div className="space-y-1.5">
                  {SANCTUARY_TRACKS.map((tr) => {
                    const selected = musicTrack === tr.id;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => handleSelectTrack(tr.id)}
                        className={`w-full text-left px-3 py-2 rounded-xl border-2 border-[#131126] transition ${
                          selected
                            ? "bg-[#6847FF] text-white shadow-[2px_2px_0_#131126]"
                            : "bg-[#F4FAF7] hover:bg-[#E2F4EC] text-[#131126]"
                        }`}
                      >
                        <p className="font-retro-mono font-bold text-xs">{tr.label}</p>
                        <p className={`font-retro-mono text-[10px] ${selected ? "text-white/85" : "text-[#383452]"}`}>
                          {tr.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-1">
                  <div className="flex items-center justify-between font-retro-mono text-[11px] font-bold text-[#131126] mb-1">
                    <span>Volume</span>
                    <span>{Math.round(musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="1"
                    step="0.05"
                    value={musicVolume}
                    onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                    className="w-full accent-[#6847FF] cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={startCalmBreath}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#BCE0FD] hover:bg-[#a9d5fc] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-[#131126] transition"
            title="Take a 12-second guided breath to water your 3D tree (+5%)"
          >
            <Wind size={15} />
            <span>Calm Breath (+5%)</span>
          </button>

          {growth > 0 && (
            <button
              type="button"
              onClick={handleReplant}
              disabled={resetting}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/95 hover:bg-[#FDD0DC] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-[#131126] transition"
              title="Plant a new 3D seedling from 0%"
            >
              <RotateCcw size={15} />
              <span className="hidden sm:inline">{resetting ? "Planting..." : "New Seedling"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="p-2.5 rounded-xl bg-white/95 hover:bg-white border-2 border-[#131126] shadow-[3px_3px_0_#131126] text-[#131126] transition"
            title={soundEnabled ? "Mute gentle chimes" : "Enable gentle chimes"}
          >
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        </div>
      </header>

      {/* ── Main Two-Column Sanctuary Layout ── */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* ── LEFT COLUMN: Interactive 3D Growing Tree Sanctuary Window ── */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white/90 backdrop-blur-md border-[3px] border-[#131126] shadow-[7px_7px_0_#131126] rounded-2xl overflow-hidden">
            {/* 3D Sanctuary Window Top Chrome */}
            <div className="bg-[#D5C7FF] border-b-[3px] border-[#131126] px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded-md bg-white border-2 border-[#131126] font-pixel-title text-[9px] text-[#131126]">
                  3D STAGE {stage.index + 1}/6
                </span>
                <span className="font-pixel-title text-xs sm:text-sm text-[#131126]">
                  {stage.label}
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-[#6BE8B9] border-2 border-[#131126] font-retro-mono font-bold text-xs text-[#131126]">
                {growth}% Grown
              </span>
            </div>

            {/* Interactive Three.js 3D Tree Viewport over Translucent Sanctuary Sky */}
            <div
              className="relative w-full aspect-square overflow-hidden"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 50% 38%, rgba(255,252,240,0.72), rgba(188,224,253,0.45) 58%, rgba(213,199,255,0.55) 100%)",
              }}
            >
              <GrowingTree3DCanvas
                growth={growth}
                watering={watering}
                stageLabel={stage.label}
              />

              {/* Radial Pastel Sparkle Burst on Watering */}
              {showBurst && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  {BURST_PARTICLES.map((p) => (
                    <span
                      key={p.id}
                      className="absolute rounded-sm border border-[#131126]"
                      style={{
                        width: `${p.size}px`,
                        height: `${p.size}px`,
                        backgroundColor: p.color,
                        "--tx": p.tx,
                        "--ty": p.ty,
                        animation: `gt-burst-fly 1.05s cubic-bezier(0.16, 1, 0.3, 1) ${p.delay} forwards`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Floating +Growth Toast */}
              {growthToast && (
                <div
                  className="absolute left-1/2 top-1/3 z-20 px-4 py-2 rounded-xl bg-[#6BE8B9] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-pixel-title text-xs text-[#131126] whitespace-nowrap pointer-events-none"
                  style={{ animation: "gt-float-toast 1.75s ease-out forwards" }}
                >
                  {growthToast}
                </div>
              )}

              {/* Stage-Up Celebration Ribbon */}
              {stageUpBanner && (
                <div className="absolute top-3 left-3 right-3 z-20 px-4 py-2.5 rounded-xl bg-[#F9C82E] border-2 border-[#131126] shadow-[4px_4px_0_#131126] flex items-center justify-center gap-2 text-[#131126]">
                  <Sparkles size={16} className="shrink-0" />
                  <span className="font-pixel-title text-[11px]">{stageUpBanner}</span>
                </div>
              )}
            </div>

            {/* Progress Bar & 6-Stage Evolution Timeline */}
            <div className="p-5 bg-white/95 border-t-[3px] border-[#131126] space-y-4">
              <p className="font-retro-mono text-xs text-[#24213A] leading-relaxed">
                {stage.desc}
              </p>

              {/* Animated Progress Track */}
              <div>
                <div className="flex items-center justify-between font-retro-mono text-[11px] font-bold text-[#131126] mb-1.5">
                  <span>Tree Vitality</span>
                  <span className="text-[#6847FF]">
                    {stage.nextStage
                      ? `${pctToNextStage}% more to ${stage.nextStage.label}`
                      : "Full Bloom Reached!"}
                  </span>
                </div>
                <div className="w-full h-4 bg-[#E2F4EC] rounded-full border-2 border-[#131126] overflow-hidden p-0.5">
                  <div
                    className="h-full bg-[#6BE8B9] rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${Math.max(growth > 0 ? 5 : 0, growth)}%` }}
                  />
                </div>
              </div>

              {/* 6-Stage Milestone Pips */}
              <div className="grid grid-cols-6 gap-1.5 pt-1">
                {STAGES.map((s, idx) => {
                  const reached = growth >= s.min;
                  const isCurrentStage = stage.index === idx;
                  return (
                    <div
                      key={s.label}
                      className={`rounded-lg border-2 border-[#131126] px-1 py-1.5 text-center transition-all ${
                        isCurrentStage
                          ? "bg-[#6847FF] text-white shadow-[2px_2px_0_#131126] -translate-y-0.5"
                          : reached
                          ? "bg-[#6BE8B9] text-[#131126]"
                          : "bg-[#F4FAF7] text-[#383452]/70"
                      }`}
                      title={`${s.label} (unlocks at ${s.min}%)`}
                    >
                      <div className="font-pixel-title text-[8px] leading-tight mb-0.5">
                        {idx + 1}
                      </div>
                      <div className="font-retro-mono font-bold text-[9px] truncate">
                        {s.short}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Gentle No-Punishment Promise Card */}
          <div className="bg-white/95 backdrop-blur-sm border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#6BE8B9] border-2 border-[#131126] flex items-center justify-center shrink-0">
              <Sprout size={16} className="text-[#131126]" />
            </div>
            <p className="font-retro-mono text-xs text-[#24213A] leading-relaxed">
              Every small step grows new 3D branches &amp; leaves. If today is hard, your tree never wilts—it waits quietly.
            </p>
          </div>
        </section>

        {/* ── RIGHT COLUMN: Reflection Input OR Interactive Gentle Tasks ── */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          {/* Full Bloom Celebration Card when at 100% */}
          {isFullBloom && (
            <div className="bg-[#F9C82E] border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-white border-2 border-[#131126] shadow-[2px_2px_0_#131126] flex items-center justify-center shrink-0">
                  <Flower2 size={22} className="text-[#131126]" />
                </div>
                <div>
                  <h3 className="font-pixel-title text-xs sm:text-sm text-[#131126] mb-1">
                    Your 3D Tree Reached Full Bloom!
                  </h3>
                  <p className="font-retro-mono text-xs text-[#24213A] leading-relaxed">
                    Sakura blossoms and golden fruit now crown your island. Rotate your 3D tree or plant a fresh seedling anytime.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReplant}
                className="shrink-0 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4FAF7] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-[#131126] transition"
              >
                Plant New Tree
              </button>
            </div>
          )}

          {loadingState ? (
            <div className="bg-white/95 backdrop-blur-sm border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-2xl p-8 text-center">
              <div className="w-10 h-10 border-4 border-[#131126] border-t-[#6847FF] rounded-full animate-spin mx-auto mb-3" />
              <p className="font-retro-mono font-bold text-xs text-[#131126]">
                Awakening your 3D sanctuary...
              </p>
            </div>
          ) : treeState.needs_human_support ? (
            /* ── Human Crisis Support Panel ── */
            <div className="bg-[#FDD0DC]/95 backdrop-blur-sm border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border-2 border-[#131126] flex items-center justify-center shrink-0">
                  <AlertCircle size={22} className="text-[#131126]" />
                </div>
                <div>
                  <h2 className="font-pixel-title text-sm sm:text-base text-[#131126]">
                    You Deserve Real Human Support
                  </h2>
                  <p className="font-retro-mono text-xs text-[#24213A] mt-0.5">
                    You do not have to carry this alone right now.
                  </p>
                </div>
              </div>

              <div className="bg-white border-2 border-[#131126] rounded-xl p-4 font-retro-mono text-xs sm:text-sm text-[#131126] leading-relaxed">
                {treeState.support_message}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-retro-mono text-xs">
                <div className="bg-white border-2 border-[#131126] rounded-xl p-3.5">
                  <p className="font-bold text-[#131126]">Tele-MANAS (India 24/7)</p>
                  <p className="text-[#6847FF] font-bold mt-1">Call 14416 (Free &amp; Confidential)</p>
                </div>
                <div className="bg-white border-2 border-[#131126] rounded-xl p-3.5">
                  <p className="font-bold text-[#131126]">Crisis Lifeline (US / Intl)</p>
                  <p className="text-[#6847FF] font-bold mt-1">Call or Text 988 • Text HOME to 741741</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartFreshConcern}
                className="px-5 py-3 bg-white hover:bg-[#F4FAF7] border-2 border-[#131126] shadow-[3px_3px_0_#131126] rounded-xl font-retro-mono font-bold text-xs text-[#131126] transition"
              >
                Return to gentle check-in
              </button>
            </div>
          ) : hasTasks ? (
            /* ── Active Gentle Tasks View ── */
            <div className="space-y-5">
              {/* Companion Reflection Banner */}
              <div className="bg-[#BCE0FD]/95 backdrop-blur-sm border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border-2 border-[#131126] font-retro-mono font-bold text-[11px] text-[#131126]">
                    <Sparkles size={13} className="text-[#6847FF]" />
                    <span>Gentle Reflection</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-[#6BE8B9] border-2 border-[#131126] font-retro-mono font-bold text-[11px] text-[#131126]">
                    {completedCount} / {tasks.length} Done
                  </span>
                </div>
                <p className="font-retro-mono text-xs sm:text-sm text-[#131126] leading-relaxed mt-2">
                  &ldquo;{treeState.acknowledgment || "Take these in any order that feels kindest to your energy today."}&rdquo;
                </p>
              </div>

              {/* Botanical Task Journal Card */}
              <div className="bg-white/95 backdrop-blur-md border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#131126]/15">
                  <div className="flex items-center gap-2">
                    <Leaf size={18} className="text-[#6847FF]" />
                    <h2 className="font-pixel-title text-xs sm:text-sm text-[#131126]">
                      Today&apos;s Gentle Steps
                    </h2>
                  </div>
                  <span className="font-retro-mono text-[11px] text-[#383452]">
                    Complete in any order • Soften any heavy step
                  </span>
                </div>

                {/* Task Cards */}
                <div className="space-y-3">
                  {tasks.map((task) => {
                    const isDone = Boolean(task.completed);
                    const sizeKey = Math.max(1, Math.min(3, Number(task.size) || 1));
                    const meta = SIZE_META[sizeKey];
                    const isRecommended = !isDone && String(task.id) === String(recommendedPendingId);
                    const isCompleting = String(completingTaskId) === String(task.id);
                    const isSoftening = String(softeningTaskId) === String(task.id);
                    const popped = String(justCompletedId) === String(task.id);

                    return (
                      <div
                        key={task.id}
                        className={`rounded-xl border-2 border-[#131126] p-4 transition-all duration-300 ${
                          isDone
                            ? "bg-[#E2F4EC]/75 opacity-75"
                            : isRecommended
                            ? "bg-[#F4FAF7] shadow-[4px_4px_0_#131126]"
                            : "bg-white shadow-[3px_3px_0_#131126]"
                        } ${popped ? "scale-[1.015]" : ""}`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                          <div className="flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-md border border-[#131126] font-retro-mono font-bold text-[10px] text-[#131126] ${meta.bg}`}
                              >
                                {meta.label} • +{meta.gain}%
                              </span>
                              {isRecommended && (
                                <span className="px-2 py-0.5 rounded-md bg-[#F9C82E] border border-[#131126] font-retro-mono font-bold text-[10px] text-[#131126]">
                                  Easiest next
                                </span>
                              )}
                              {task.softened && !isDone && (
                                <span className="px-2 py-0.5 rounded-md bg-[#FDD0DC] border border-[#131126] font-retro-mono font-bold text-[10px] text-[#131126]">
                                  Softened
                                </span>
                              )}
                              {isDone && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#6BE8B9] border border-[#131126] font-retro-mono font-bold text-[10px] text-[#131126]">
                                  <Check size={11} strokeWidth={3} />
                                  <span>Nourished</span>
                                </span>
                              )}
                            </div>

                            <p
                              className={`font-retro-mono font-bold text-xs sm:text-sm leading-relaxed ${
                                isDone ? "line-through text-[#383452]" : "text-[#131126]"
                              }`}
                            >
                              {task.text}
                            </p>
                          </div>

                          {/* Action Buttons */}
                          {!isDone && (
                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                              {!task.softened && (
                                <button
                                  type="button"
                                  onClick={() => handleSoftenTask(task.id)}
                                  disabled={isSoftening || isCompleting}
                                  title="Too heavy right now? Swap for a tiny 30-second step"
                                  className="px-2.5 py-2 rounded-lg bg-white hover:bg-[#FDD0DC] border-2 border-[#131126] font-retro-mono font-bold text-[11px] text-[#131126] flex items-center gap-1 transition"
                                >
                                  <Feather size={13} />
                                  <span>{isSoftening ? "..." : "Gentler"}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleCompleteTask(task.id)}
                                disabled={isCompleting}
                                className="px-3.5 py-2 rounded-lg bg-[#6BE8B9] hover:bg-[#57dca9] border-2 border-[#131126] shadow-[2px_2px_0_#131126] font-retro-mono font-bold text-xs text-[#131126] flex items-center gap-1.5 transition active:translate-x-[1px] active:translate-y-[1px]"
                              >
                                {isCompleting ? (
                                  <div className="w-3.5 h-3.5 border-2 border-[#131126] border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <>
                                    <Droplets size={14} />
                                    <span>Water &amp; Done</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add Your Own Tiny Step */}
                <div className="pt-2">
                  {showCustomInput ? (
                    <form onSubmit={handleAddCustomStep} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={customStepText}
                        onChange={(e) => setCustomStepText(e.target.value)}
                        placeholder="E.g. Drank tea, took medication, opened the blinds..."
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F4FAF7] border-2 border-[#131126] font-retro-mono text-xs text-[#131126] focus:outline-none focus:bg-white"
                        maxLength={120}
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={!customStepText.trim()}
                          className="px-4 py-2.5 rounded-xl bg-[#6847FF] hover:bg-[#5837f0] disabled:bg-[#E2F4EC] disabled:text-[#383452] text-white border-2 border-[#131126] font-retro-mono font-bold text-xs transition"
                        >
                          Add (+10%)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowCustomInput(false);
                            setCustomStepText("");
                          }}
                          className="px-3 py-2.5 rounded-xl bg-white hover:bg-[#FDD0DC] border-2 border-[#131126] font-retro-mono font-bold text-xs text-[#131126]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowCustomInput(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4FAF7] hover:bg-[#E2F4EC] border-2 border-[#131126] font-retro-mono font-bold text-xs text-[#131126] transition"
                    >
                      <Plus size={14} />
                      <span>Add my own tiny win (+10%)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* All Done Celebration OR Switch Concern Action */}
              {allDone ? (
                <div className="bg-[#6BE8B9] border-[3px] border-[#131126] shadow-[5px_5px_0_#131126] rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-pixel-title text-xs sm:text-sm text-[#131126] mb-1">
                      Every Step Tended!
                    </h3>
                    <p className="font-retro-mono text-xs text-[#131126]">
                      Your 3D tree soaked up every bit of care. Ready to share how you feel now?
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartFreshConcern}
                    className="shrink-0 px-5 py-3 rounded-xl bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[3px_3px_0_#131126] text-white font-retro-mono font-bold text-xs flex items-center gap-2 transition"
                  >
                    <RefreshCw size={15} />
                    <span>Check In Again</span>
                  </button>
                </div>
              ) : (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleStartFreshConcern}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D5C7FF] hover:bg-[#c6b5fc] border-2 border-[#131126] shadow-[3px_3px_0_#131126] font-retro-mono font-bold text-xs text-[#131126] transition"
                  >
                    <RefreshCw size={14} />
                    <span>Something else on your mind?</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* ── Initial / New Check-In Form Card ── */
            <div className="bg-white/95 backdrop-blur-md border-[3px] border-[#131126] shadow-[7px_7px_0_#131126] rounded-2xl p-6 sm:p-8 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#6BE8B9] border-2 border-[#131126] shadow-[2px_2px_0_#131126] rounded-md font-retro-mono font-bold text-[11px] text-[#131126] mb-3.5">
                  <Leaf size={13} />
                  <span>Gentle Daily Progress</span>
                </span>
                <h1 className="font-pixel-title text-lg sm:text-2xl text-[#131126] mb-3 leading-[1.45]">
                  Grow with Small Steps
                </h1>
                <p className="font-retro-mono text-xs sm:text-sm text-[#24213A] leading-relaxed">
                  Share what feels heavy or tap a quick mood below. You&apos;ll get 4 tiny, realistic steps matched to your energy right now—watch your 3D tree grow branch by branch.
                </p>
              </div>

              {/* Quick Mood Starter Chips */}
              <div>
                <p className="font-retro-mono font-bold text-[11px] uppercase text-[#383452] mb-2.5">
                  Quick mood starters (optional):
                </p>
                <div className="flex flex-wrap gap-2">
                  {MOOD_CHIPS.map((chip) => {
                    const active = selectedChip === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => handleSelectChip(chip)}
                        className={`px-3 py-1.5 rounded-lg border-2 border-[#131126] font-retro-mono font-bold text-xs transition ${
                          active
                            ? "bg-[#6847FF] text-white shadow-[2px_2px_0_#131126]"
                            : "bg-[#F4FAF7] hover:bg-[#D5C7FF] text-[#131126]"
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reflection Form */}
              <form onSubmit={handleSubmitStatement} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="font-retro-mono font-bold text-xs uppercase text-[#131126]">
                      What&apos;s going on today?
                    </label>
                    {statementInput.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setStatementInput("");
                          setSelectedChip("");
                        }}
                        className="font-retro-mono text-[11px] font-bold text-[#6847FF] hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <textarea
                      value={statementInput}
                      onChange={(e) => setStatementInput(e.target.value)}
                      placeholder="Type freely in your own words, or tap a mood chip above..."
                      className="w-full h-32 pl-4 pr-14 py-3.5 rounded-xl bg-[#F4FAF7] border-2 border-[#131126] text-[#131126] placeholder-[#383452]/60 focus:outline-none focus:bg-white transition resize-none font-retro-mono text-xs sm:text-sm leading-relaxed"
                      required
                    />
                    <div className="absolute right-3 bottom-3 z-10 flex items-center gap-2">
                      {isRecording ? (
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="px-2.5 py-2 bg-[#FF85A6] hover:bg-[#f57396] text-[#131126] border-2 border-[#131126] shadow-[2px_2px_0_#131126] rounded-lg transition flex items-center gap-1.5 animate-pulse"
                          title="Stop recording"
                        >
                          <Square size={14} />
                          <span className="text-[10px] font-bold font-retro-mono">{recordingTime}s</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={startRecording}
                          disabled={submitting || sttLoading}
                          className="p-2.5 bg-white hover:bg-[#E2F4EC] border-2 border-[#131126] shadow-[2px_2px_0_#131126] text-[#131126] rounded-lg transition flex items-center justify-center disabled:opacity-50"
                          title="Speak instead of typing"
                        >
                          {sttLoading ? (
                            <div className="w-4 h-4 border-2 border-[#6847FF] border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Mic size={15} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {submitting && (
                  <div className="p-3.5 rounded-xl bg-[#E2F4EC] border-2 border-[#131126] text-[#131126] font-retro-mono text-xs flex items-center gap-2.5">
                    <div className="w-4 h-4 border-2 border-[#6847FF] border-t-transparent rounded-full animate-spin shrink-0" />
                    <span>Crafting gentle steps matched to your energy...</span>
                  </div>
                )}

                {apiError && (
                  <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#FDD0DC] border-2 border-[#131126] text-[#131126] font-retro-mono text-xs font-bold leading-relaxed">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>{apiError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !statementInput.trim()}
                  className={`w-full py-4 border-2 border-[#131126] rounded-xl font-retro-mono font-bold text-sm flex items-center justify-center gap-2.5 transition ${
                    submitting || !statementInput.trim()
                      ? "bg-[#E2F4EC] text-[#383452] cursor-not-allowed"
                      : "bg-[#6847FF] hover:bg-[#5837f0] text-white shadow-[4px_4px_0_#131126] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#131126]"
                  }`}
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-[#131126] border-t-transparent rounded-full animate-spin" />
                      <span>Growing Your Steps...</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      <span>Generate Sized Tasks</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </section>
      </main>

      {/* ── Guided 12-Second Calm Breath Modal ── */}
      {breathOpen && (
        <div className="fixed inset-0 z-50 bg-[#131126]/65 flex items-center justify-center p-4">
          <div className="bg-white border-[3px] border-[#131126] shadow-[8px_8px_0_#131126] rounded-2xl max-w-md w-full p-7 text-center space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#BCE0FD] border-2 border-[#131126] font-retro-mono font-bold text-xs text-[#131126]">
              <Wind size={14} />
              <span>Sanctuary Breathing Ritual</span>
            </span>

            <div className="py-4 flex items-center justify-center">
              <div
                className={`w-36 h-36 rounded-full border-[3px] border-[#131126] shadow-[4px_4px_0_#131126] flex flex-col items-center justify-center transition-all duration-[3800ms] ease-in-out ${
                  breathPhase === "inhale"
                    ? "scale-115 bg-[#BCE0FD]"
                    : breathPhase === "hold"
                    ? "scale-115 bg-[#D5C7FF]"
                    : breathPhase === "exhale"
                    ? "scale-90 bg-[#6BE8B9]"
                    : "scale-100 bg-[#6BE8B9]"
                }`}
              >
                <span className="font-pixel-title text-xs text-[#131126] uppercase">
                  {breathPhase === "inhale"
                    ? "Inhale..."
                    : breathPhase === "hold"
                    ? "Hold..."
                    : breathPhase === "exhale"
                    ? "Exhale..."
                    : "Nourished!"}
                </span>
                {breathPhase !== "done" && (
                  <span className="font-retro-mono font-bold text-xs text-[#24213A] mt-2">
                    {breathSecondsLeft}s
                  </span>
                )}
              </div>
            </div>

            <p className="font-retro-mono text-xs sm:text-sm text-[#24213A] leading-relaxed">
              {breathPhase === "done"
                ? "Beautiful breath. Your 3D tree received +5% gentle nourishment!"
                : "Follow the circle slowly—4s breathe in, 4s hold softly, 4s release."}
            </p>

            <button
              type="button"
              onClick={closeCalmBreath}
              className="w-full py-3 rounded-xl bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[3px_3px_0_#131126] text-white font-retro-mono font-bold text-xs transition"
            >
              {breathPhase === "done" ? "Back to My 3D Tree" : "Close"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GrowingTreeGame;
