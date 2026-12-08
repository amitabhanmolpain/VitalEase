import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft, Send, Leaf, RefreshCw, AlertCircle, Mic, Square } from "lucide-react";
import { growingTreeAPI } from "../../services/growingTreeApi";

// ─── Sound Engine (Web Audio API — no files needed) ─────────────────────────
const playGrowthSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const play = (freq, start, dur, type = "sine", gain = 0.18) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = type; osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + start + dur * 0.6);
      g.gain.setValueAtTime(0, ctx.currentTime + start);
      g.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    };
    // Leaf rustle chime — C E G B sequence
    play(523, 0,    0.4, "triangle", 0.15);
    play(659, 0.12, 0.4, "triangle", 0.12);
    play(784, 0.24, 0.5, "triangle", 0.14);
    play(988, 0.36, 0.6, "triangle", 0.13);
    play(1046, 0.48, 0.7, "sine",     0.15);
    // Sub‑bass thump for "weight of growth"
    play(80,  0,    0.3, "sine",     0.08);
  } catch (_) {}
};

const playStageUpSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.09);
      g.gain.setValueAtTime(0, ctx.currentTime + idx * 0.09);
      g.gain.linearRampToValueAtTime(0.18, ctx.currentTime + idx * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.09 + 0.5);
      osc.start(ctx.currentTime + idx * 0.09);
      osc.stop(ctx.currentTime + idx * 0.09 + 0.55);
    });
  } catch (_) {}
};

const playTaskGeneratedSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.07);
      g.gain.setValueAtTime(0, ctx.currentTime + i * 0.07);
      g.gain.linearRampToValueAtTime(0.14, ctx.currentTime + i * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.07 + 0.35);
      osc.start(ctx.currentTime + i * 0.07);
      osc.stop(ctx.currentTime + i * 0.07 + 0.4);
    });
  } catch (_) {}
};

const playCompleteSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const play = (freq, start, dur, gain = 0.14) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = "sine"; osc.frequency.value = freq;
      g.gain.setValueAtTime(0, ctx.currentTime + start);
      g.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    };
    play(523.25, 0, 0.2); play(659.25, 0.09, 0.22); play(783.99, 0.18, 0.32);
  } catch (_) {}
};

const playWaterDropSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.connect(g); g.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(650, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1450, ctx.currentTime + 0.08);
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.09);
  } catch (_) {}
};

const playWoodClickSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.connect(g); g.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.04);
    g.gain.setValueAtTime(0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.05);
  } catch (_) {}
};

const playResetSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [659.25, 554.37, 440, 329.63];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.06);
      g.gain.setValueAtTime(0, ctx.currentTime + i * 0.06);
      g.gain.linearRampToValueAtTime(0.08, ctx.currentTime + i * 0.06 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.06 + 0.25);
      osc.start(ctx.currentTime + i * 0.06);
      osc.stop(ctx.currentTime + i * 0.06 + 0.3);
    });
  } catch (_) {}
};

const playMicStartSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const play = (freq, start, dur) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = "sine"; osc.frequency.value = freq;
      g.gain.setValueAtTime(0, ctx.currentTime + start);
      g.gain.linearRampToValueAtTime(0.08, ctx.currentTime + start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    };
    play(880, 0, 0.08);
    play(1046, 0.08, 0.12);
  } catch (_) {}
};

const playMicSuccessSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const play = (freq, start, dur) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(ctx.destination);
      osc.type = "triangle"; osc.frequency.value = freq;
      g.gain.setValueAtTime(0, ctx.currentTime + start);
      g.gain.linearRampToValueAtTime(0.1, ctx.currentTime + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.05);
    };
    play(523, 0, 0.15);
    play(659, 0.08, 0.15);
    play(784, 0.16, 0.25);
  } catch (_) {}
};

// ─── Tree Stages ─────────────────────────────────────────────────────────────
const STAGES = [
  { min: 0,  img: "/tree_stage_1.png", label: "Seedling",    desc: "A tiny sprout pushing through the soil" },
  { min: 16, img: "/tree_stage_2.png", label: "Sapling",     desc: "Small and hopeful, reaching for the light" },
  { min: 36, img: "/tree_stage_3.png", label: "Young Tree",  desc: "Branches forming, learning to stand tall" },
  { min: 56, img: "/tree_stage_4.png", label: "Fuller Tree", desc: "Spreading wide with growing confidence" },
  { min: 76, img: "/tree_stage_5.png", label: "Tall & Strong", desc: "Nearly there — roots deep, crown full" },
  { min: 96, img: "/tree_stage_6.png", label: "Full Bloom",  desc: "Blossoms, fruit, and golden light 🌸" },
];

const getStage = (growth) => {
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (growth >= STAGES[i].min) return { ...STAGES[i], index: i };
  }
  return { ...STAGES[0], index: 0 };
};

// ─── Particle Component ───────────────────────────────────────────────────────
const GrowthParticles = ({ active }) => {
  if (!active) return null;
  const particles = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: 30 + Math.random() * 40,
    delay: Math.random() * 0.5,
    size: 4 + Math.random() * 8,
    color: ["#34d399","#6ee7b7","#a7f3d0","#fbbf24","#86efac"][Math.floor(Math.random() * 5)],
    angle: Math.random() * 360,
    dist: 60 + Math.random() * 80,
  }));
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.x}%`, bottom: "40%",
            width: p.size, height: p.size,
            background: p.color,
            animation: `particle-fly 1.2s ease-out ${p.delay}s forwards`,
            "--angle": `${p.angle}deg`,
            "--dist": `${p.dist}px`,
            opacity: 0,
          }}
        />
      ))}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const GrowingTreeGame = ({ onExit }) => {
  const [treeState, setTreeState] = useState({
    tree_growth: 0, tasks: [], completed_tasks: [], remaining_tasks: [],
    current_mood: "", acknowledgment: "", needs_human_support: false, support_message: ""
  });
  const [statementInput, setStatementInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completingTaskId, setCompletingTaskId] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [isNewThreadMode, setIsNewThreadMode] = useState(false);
  const [apiError, setApiError] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [sttLoading, setSttLoading] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);

  // Growth animation state
  const [growing, setGrowing] = useState(false);
  const [showParticles, setShowParticles] = useState(false);
  const [stageUp, setStageUp] = useState(false);
  const [displayedImg, setDisplayedImg] = useState("/tree_stage_1.png");
  const [imgFading, setImgFading] = useState(false);
  const prevStageRef = useRef(0);

  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Playpen+Sans:wght@400;600;700&family=Outfit:wght@300;400;600;800&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
    loadTreeState();
    return () => { document.head.removeChild(link); };
  }, []);

  // Sync displayed image whenever growth changes — with crossfade if stage changed
  useEffect(() => {
    const stage = getStage(treeState.tree_growth || 0);
    if (stage.index !== prevStageRef.current) {
      // Stage changed — crossfade and play fanfare
      setImgFading(true);
      if (stage.index > prevStageRef.current) {
        playStageUpSound();
      }
      setTimeout(() => {
        setDisplayedImg(stage.img);
        setImgFading(false);
        prevStageRef.current = stage.index;
        setStageUp(true);
        setTimeout(() => setStageUp(false), 3000);
      }, 350);
    } else {
      setDisplayedImg(stage.img);
    }
  }, [treeState.tree_growth]);

  const triggerGrowthAnimation = useCallback(() => {
    setGrowing(true);
    setShowParticles(true);
    playGrowthSound();
    setTimeout(() => setGrowing(false), 900);
    setTimeout(() => setShowParticles(false), 1500);
  }, []);

  const loadTreeState = async () => {
    try {
      const data = await growingTreeAPI.getState();
      if (data) {
        setTreeState(data);
        const stage = getStage(data.tree_growth || 0);
        setDisplayedImg(stage.img);
        prevStageRef.current = stage.index;
      }
    } catch (err) { console.error("Failed to load tree state", err); }
  };

  const handleSubmitStatement = async (e) => {
    e.preventDefault();
    if (!statementInput.trim()) return;
    try {
      playWoodClickSound();
      setSubmitting(true);
      setApiError("");
      setStreamingText("");
      
      let accumulated = "";
      
      await growingTreeAPI.generateTasksStream(
        statementInput,
        isNewThreadMode,
        (chunk) => {
          accumulated += chunk;
          setStreamingText(accumulated);
        },
        () => {
          try {
            const data = JSON.parse(accumulated);
            if (data.needs_human_support) {
              setTreeState(prev => ({ ...prev, needs_human_support: true, support_message: data.message, tasks: [], acknowledgment: "" }));
            } else {
              const tasks = (data.tasks || []).map(t => ({ ...t, completed: t.completed || false }));
              setTreeState(prev => ({ ...prev, tasks, acknowledgment: data.acknowledgment || "", needs_human_support: false, support_message: "" }));
              playTaskGeneratedSound();
            }
            setStatementInput("");
            setIsNewThreadMode(false);
            setStreamingText("");
          } catch (jsonErr) {
            console.error("Failed to parse streamed response", jsonErr);
            setApiError("Failed to process server response. Please try again.");
          }
        },
        (err) => {
          console.error("Failed to generate tasks stream", err);
          setApiError(err.message || "Failed to generate tasks due to an upstream API error.");
          setTreeState(prev => ({ ...prev, tasks: [] }));
          setStreamingText("");
        }
      );
    } finally {
      setSubmitting(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/wav" });
        await handleTranscribe(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      playMicStartSound();
      setIsRecording(true);
      setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Microphone access denied or error:", err);
      setApiError("Could not access microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
    }
  };

  const handleTranscribe = async (audioBlob) => {
    try {
      setSttLoading(true);
      setApiError("");
      const result = await growingTreeAPI.transcribeAudio(audioBlob);
      if (result && result.text) {
        setStatementInput(prev => (prev ? prev + " " + result.text : result.text));
        playMicSuccessSound();
      } else {
        setApiError("No speech detected. Please speak closer to the microphone.");
      }
    } catch (err) {
      console.error("Transcription error:", err);
      setApiError(err.response?.data?.error || err.message || "Failed to transcribe audio.");
    } finally {
      setSttLoading(false);
    }
  };

  const handleCompleteTask = async (taskId) => {
    const task = treeState.tasks.find(t => t.id === taskId);
    const taskSize = task ? (task.size || 1) : 1;
    playWaterDropSound();
    setTimeout(() => playCompleteSound(), 80);
    try {
      setCompletingTaskId(taskId);
      const data = await growingTreeAPI.completeTask(taskId, taskSize);

      if (data && data.tasks && data.tasks.length > 0) {
        const prevGrowth = treeState.tree_growth || 0;
        setTreeState(data);
        if ((data.tree_growth || 0) > prevGrowth) triggerGrowthAnimation();
      } else {
        const inc = taskSize * 10;
        setTreeState(prev => ({
          ...prev,
          tree_growth: Math.min(100, (prev.tree_growth || 0) + inc),
          tasks: prev.tasks.map(t => t.id === taskId ? { ...t, completed: true } : t)
        }));
        triggerGrowthAnimation();
      }
    } catch (_) {
      const inc = taskSize * 10;
      setTreeState(prev => ({
        ...prev,
        tree_growth: Math.min(100, (prev.tree_growth || 0) + inc),
        tasks: prev.tasks.map(t => t.id === taskId ? { ...t, completed: true } : t)
      }));
      triggerGrowthAnimation();
    } finally { setCompletingTaskId(null); }
  };

  const handleResetTasks = () => {
    playResetSound();
    setTreeState(prev => ({ ...prev, tasks: [], acknowledgment: "", needs_human_support: false, support_message: "" }));
  };

  const handleReplant = async () => {
    setResetting(true);
    // Fade out then swap to seedling
    setImgFading(true);
    await new Promise(r => setTimeout(r, 500));
    setDisplayedImg("/tree_stage_1.png");
    prevStageRef.current = 0;
    setImgFading(false);
    // Reset all state locally immediately
    const fresh = {
      tree_growth: 0, tasks: [], completed_tasks: [], remaining_tasks: [],
      current_mood: "", acknowledgment: "", needs_human_support: false, support_message: ""
    };
    setTreeState(fresh);
    // Persist to backend
    try { await growingTreeAPI.resetTree(); } catch (_) {}
    setResetting(false);
  };

  const stage = getStage(treeState.tree_growth || 0);
  const hasTasks = treeState.tasks && treeState.tasks.length > 0;
  const allDone = hasTasks && treeState.tasks.every(t => t.completed);

  return (
    <div
      className="min-h-screen w-full flex flex-col relative overflow-hidden"
      style={{ backgroundImage: "url('/growing_tree_bg.png')", backgroundSize: "cover", backgroundPosition: "center" }}
    >
      <div className="absolute inset-0 bg-[#131126]/35 z-0" />

      <style>{`
        @keyframes particle-fly {
          0%   { transform: translate(0,0) scale(1); opacity: 1; }
          100% { transform: translate(calc(cos(var(--angle)) * var(--dist)), calc(sin(var(--angle)) * var(--dist) - 80px)) scale(0); opacity: 0; }
        }
        @keyframes tree-pop {
          0%   { transform: scale(1); filter: brightness(1); }
          30%  { transform: scale(1.12); filter: brightness(1.5) drop-shadow(0 0 24px #6BE8B9); }
          60%  { transform: scale(1.06); filter: brightness(1.2) drop-shadow(0 0 12px #6BE8B9); }
          100% { transform: scale(1); filter: brightness(1); }
        }
        @keyframes stage-badge {
          0%   { opacity: 0; transform: translateY(12px) scale(0.9); }
          15%  { opacity: 1; transform: translateY(0) scale(1.05); }
          80%  { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(-6px); }
        }
        .tree-growing { animation: tree-pop 0.9s cubic-bezier(0.36,0.07,0.19,0.97) forwards; }
        .img-fade-out { opacity: 0; transition: opacity 0.35s ease; }
        .img-fade-in  { opacity: 1; transition: opacity 0.35s ease 0.35s; }
        .stage-banner { animation: stage-badge 3s ease forwards; }
        .growth-fill  { background: #6BE8B9; transition: width 1.2s cubic-bezier(0.25,0.8,0.25,1); }
        .sticky {
          background: linear-gradient(160deg, #fffde0 0%, #fff9b0 100%);
          border: 3px solid #131126;
          border-radius: 10px 10px 28px 10px;
          box-shadow: 6px 6px 0 #131126;
          transform: rotate(-1deg); transition: transform 0.3s ease; position: relative;
        }
        .sticky:hover { transform: rotate(0deg) scale(1.01); }
        .task-line { border-bottom: 1.5px dashed rgba(19,17,38,0.18); }
      `}</style>

      {/* Floating Back */}
      <button
        type="button"
        onClick={() => { playWoodClickSound(); onExit(); }}
        className="absolute top-5 left-5 z-20 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F4FAF7] border-2 border-[#131126] shadow-[3px_3px_0_#131126] text-[#131126] transition-all font-retro-mono font-bold text-xs"
      >
        <ArrowLeft size={15} />
        <span>Back to Dashboard</span>
      </button>

      {/* Main layout */}
      <main className="relative z-10 flex-1 flex flex-col md:flex-row items-center justify-center gap-8 px-6 py-16 md:py-10 max-w-6xl mx-auto w-full">

        {/* ── LEFT: Tree ── */}
        <section className="flex flex-col items-center justify-center gap-3 md:w-5/12">

          {/* Stage-up banner */}
          {stageUp && (
            <div className="stage-banner px-4 py-2 rounded-xl bg-[#6BE8B9] border-2 border-[#131126] shadow-[3px_3px_0_#131126] text-[#131126] font-retro-mono text-xs font-bold uppercase flex items-center gap-2">
              <Leaf size={14} className="animate-bounce" />
              <span>Your tree grew! &rarr; {stage.label}</span>
            </div>
          )}

          {/* Tree image with glow ring during growth */}
          <div className="relative flex items-center justify-center">
            {growing && (
              <div className="absolute inset-0 rounded-full bg-[#6BE8B9]/20 animate-ping scale-110 pointer-events-none" />
            )}

            <GrowthParticles active={showParticles} />

            <img
              src={displayedImg}
              alt={stage.label}
              className={`w-[360px] h-[360px] md:w-[440px] md:h-[440px] object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.75)] ${imgFading ? "img-fade-out" : "img-fade-in"} ${growing ? "tree-growing" : ""}`}
            />

            {/* Ground glow */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-44 h-6 bg-[#6BE8B9]/30 blur-2xl rounded-full pointer-events-none" />
          </div>

          {/* Stage info card */}
          <div className="bg-white/95 border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-2xl px-5 py-4 w-72 text-center">
            <p className="font-pixel-title text-[11px] text-[#131126] uppercase mb-1">{stage.label}</p>
            <p className="font-retro-mono text-[11px] text-[#383452] mb-3">{stage.desc}</p>

            {/* Growth bar */}
            <div className="w-full bg-[#E2F4EC] rounded-full h-3.5 overflow-hidden border-2 border-[#131126] mb-1.5">
              <div className="growth-fill h-full" style={{ width: `${treeState.tree_growth || 0}%` }} />
            </div>
            <p className="font-retro-mono font-bold text-[11px] text-[#131126]">{treeState.tree_growth || 0}% grown</p>
          </div>

          <p className="text-center text-white font-retro-mono text-[11px] drop-shadow max-w-xs leading-relaxed">
            &ldquo;Every small step is a leaf. If today is hard, your tree just waits.&rdquo;
          </p>

          {/* New Thread button */}
          <button
            type="button"
            onClick={() => {
              setTreeState(prev => ({ ...prev, tasks: [] }));
              setIsNewThreadMode(true);
              setStatementInput("");
            }}
            disabled={resetting}
            className="mt-1 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D5C7FF] hover:bg-[#c6b5fc] border-2 border-[#131126] shadow-[3px_3px_0_#131126] text-[#131126] font-retro-mono font-bold text-xs transition"
          >
            <Leaf size={15} />
            <span>{resetting ? "Replanting..." : "Something else bothering you?"}</span>
          </button>
        </section>

        {/* ── RIGHT: Interaction ── */}
        <section className="flex flex-col gap-5 md:w-7/12 w-full">

          {treeState.needs_human_support ? (
            <div className="bg-[#FDD0DC] rounded-2xl p-6 border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] text-[#131126] space-y-4">
              <div className="flex items-center gap-2 text-[#131126]">
                <AlertCircle size={20} />
                <span className="font-pixel-title text-xs uppercase">You deserve real support</span>
              </div>
              <p className="font-retro-mono text-xs sm:text-sm text-[#24213A] leading-relaxed">{treeState.support_message}</p>
              <button
                type="button"
                onClick={handleResetTasks}
                className="px-5 py-2.5 bg-white hover:bg-[#F4FAF7] border-2 border-[#131126] shadow-[3px_3px_0_#131126] text-[#131126] font-retro-mono font-bold rounded-xl transition text-xs"
              >
                Share something else
              </button>
            </div>

          ) : hasTasks ? (
            <div className="space-y-4">
              {treeState.acknowledgment && (
                <div className="bg-white/95 border-2 border-[#131126] shadow-[4px_4px_0_#131126] rounded-xl p-4">
                  <p className="text-[#131126] font-retro-mono text-xs sm:text-sm leading-relaxed">
                    <span className="text-[#6847FF] font-bold mr-1.5">*</span>
                    &ldquo;{treeState.acknowledgment}&rdquo;
                  </p>
                </div>
              )}

              {/* Sticky note */}
              <div className="sticky font-hand p-7 pt-10 relative" style={{ fontFamily: "'Playpen Sans', 'Caveat', cursive" }}>
                <svg className="absolute -top-6 left-1/2 -translate-x-1/2 drop-shadow-lg z-20" width="44" height="44" viewBox="0 0 100 100" fill="none">
                  <path d="M47 50 L39 83 L43 84 L51 51 Z" fill="#9ca3af"/>
                  <ellipse cx="50" cy="33" rx="14" ry="14" fill="#ef4444"/>
                  <ellipse cx="50" cy="23" rx="10" ry="5.5" fill="#dc2626"/>
                  <ellipse cx="48" cy="21" rx="3.5" ry="1.8" fill="#fff" opacity="0.55"/>
                  <ellipse cx="50" cy="44" rx="12" ry="4.5" fill="#b91c1c"/>
                </svg>
                <div className="absolute top-0 bottom-0 left-5 w-[2px] bg-red-400/25" />

                <div className="pl-3 space-y-3">
                  <h3 className="text-[#131126] font-pixel-title uppercase text-xs border-b-2 border-[#131126]/15 pb-2.5 mb-3 flex items-center gap-2">
                    <Leaf size={15} className="text-[#131126]" />
                    <span>Today&apos;s Tasks</span>
                  </h3>

                  {treeState.tasks.map((task) => {
                    const firstPending = treeState.tasks.find(t => !t.completed);
                    const isCurrent = firstPending && firstPending.id === task.id;
                    const isDone = task.completed;

                    return (
                      <div key={task.id} className={`task-line pb-2.5 flex items-start justify-between gap-3 transition-all duration-500 ${isDone ? "opacity-40" : isCurrent ? "" : "opacity-45"}`}>
                        <div className="flex-1">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className={`font-retro-mono text-[10px] font-bold px-2 py-0.5 rounded border border-[#131126] text-[#131126] ${task.size === 3 ? "bg-[#D5C7FF]" : task.size === 2 ? "bg-[#BCE0FD]" : "bg-[#6BE8B9]"}`}>
                              {task.size === 3 ? "big step" : task.size === 2 ? "medium" : "tiny"}
                            </span>
                            {isDone && <span className="font-retro-mono text-[10px] text-[#131126] font-bold">Done</span>}
                          </div>
                          <p className={`text-lg md:text-xl font-bold leading-tight text-[#131126] ${isDone ? "line-through text-stone-500" : ""}`}>{task.text}</p>
                        </div>

                        {isCurrent && !isDone && (
                          <button
                            type="button"
                            onClick={() => handleCompleteTask(task.id)}
                            disabled={completingTaskId === task.id}
                            className="shrink-0 px-3.5 py-1.5 bg-[#6BE8B9] hover:bg-[#57dca9] border-2 border-[#131126] shadow-[2px_2px_0_#131126] text-[#131126] font-retro-mono font-bold rounded-lg text-xs transition"
                          >
                            {completingTaskId === task.id
                              ? <div className="w-3.5 h-3.5 border-2 border-[#131126] border-t-transparent rounded-full animate-spin" />
                              : "Done"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {allDone && (
                <button
                  type="button"
                  onClick={handleResetTasks}
                  className="w-full py-3.5 bg-[#6BE8B9] hover:bg-[#57dca9] border-2 border-[#131126] shadow-[4px_4px_0_#131126] text-[#131126] font-retro-mono font-bold text-sm rounded-xl transition flex items-center justify-center gap-2"
                >
                  <RefreshCw size={16} />
                  <span>Share how you&apos;re feeling now</span>
                </button>
              )}
            </div>

          ) : (
            /* Input form card */
            <div className="bg-white/95 border-[3px] border-[#131126] shadow-[6px_6px_0_#131126] rounded-2xl p-6 sm:p-8 space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#6BE8B9] border-2 border-[#131126] rounded-md font-retro-mono font-bold text-[11px] text-[#131126] mb-3">
                  <Leaf size={13} />
                  <span>Gentle Daily Progress</span>
                </span>
                <h2 className="font-pixel-title text-lg sm:text-xl text-[#131126] mb-2.5 leading-[1.45]">
                  Grow with Small Steps
                </h2>
                <p className="font-retro-mono text-xs sm:text-sm text-[#24213A] leading-relaxed">
                  Share what&apos;s going on — you&apos;ll get a short list of tiny tasks matched to your energy today.
                  No pressure. Just you and your growing tree.
                </p>
              </div>
              <form onSubmit={handleSubmitStatement} className="flex flex-col gap-4">
                <div>
                  <label className="font-retro-mono text-[#131126] text-xs font-bold uppercase block mb-2">
                    What&apos;s going on today?
                  </label>
                  <div className="relative">
                    <textarea
                      value={statementInput}
                      onChange={e => setStatementInput(e.target.value)}
                      placeholder="E.g. Feeling overwhelmed with coursework, or just really low on energy today..."
                      className="w-full h-32 pl-4 pr-14 py-3.5 rounded-xl bg-[#F4FAF7] border-2 border-[#131126] text-[#131126] placeholder-[#383452]/55 focus:outline-none focus:bg-white transition resize-none font-retro-mono text-xs sm:text-sm leading-relaxed"
                      required
                    />
                    <div className="absolute right-3 bottom-3 z-10 flex items-center gap-2">
                      {isRecording ? (
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="p-2.5 bg-[#FF85A6] hover:bg-[#f57396] text-[#131126] border-2 border-[#131126] shadow-[2px_2px_0_#131126] rounded-lg transition flex items-center justify-center gap-1.5 animate-pulse"
                        >
                          <Square size={15} />
                          <span className="text-[10px] font-bold font-retro-mono">{recordingTime}s</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={startRecording}
                          disabled={submitting || sttLoading}
                          className="p-2.5 bg-white hover:bg-[#E2F4EC] border-2 border-[#131126] shadow-[2px_2px_0_#131126] text-[#131126] rounded-lg transition flex items-center justify-center disabled:opacity-50"
                          title="Record your voice"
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
                  <div className="p-3.5 rounded-xl bg-[#E2F4EC] border-2 border-[#131126] text-[#131126] font-retro-mono text-xs leading-relaxed">
                    <span className="animate-pulse inline-block mr-1.5 font-bold text-[#6847FF]">*</span>
                    {streamingText ? "Generating gentle tasks..." : "Connecting to companion..."}
                  </div>
                )}
                {apiError && (
                  <div className="flex items-center gap-2 p-3.5 rounded-xl bg-[#FDD0DC] border-2 border-[#131126] text-[#131126] font-retro-mono text-xs font-bold leading-relaxed">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>{apiError}</span>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={submitting || !statementInput.trim()}
                  className="w-full py-4 bg-[#6847FF] hover:bg-[#5837f0] border-2 border-[#131126] shadow-[4px_4px_0_#131126] text-white font-retro-mono font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#131126]"
                >
                  {submitting
                    ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    : <><Send size={16} /><span>Generate Sized Tasks</span></>}
                </button>
              </form>
            </div>
          )}
        </section>
      </main>

    </div>
  );
};

export default GrowingTreeGame;
