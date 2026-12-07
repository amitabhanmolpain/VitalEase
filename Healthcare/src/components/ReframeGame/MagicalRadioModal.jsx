import React, { useEffect, useRef, useState } from 'react';
import {
  Radio,
  GripVertical,
  Maximize2,
  Volume2,
  Send,
  Loader2,
  SkipForward,
  Square,
  Heart,
  Phone,
  ShieldAlert,
  Music,
  Music2,
  Disc3,
  Flower2,
  Moon,
  Sparkles,
} from 'lucide-react';
import {
  MOOD_CHIPS,
  CRISIS_HELPLINES,
  CRISIS_MESSAGE,
  RADIO_FOOTER_NOTE,
  pickMusic,
  loadRecentTracks,
  recordRecentTrack,
  loadFavoriteTracks,
  toggleFavoriteTrack,
  hasOfferedFavoriteThisSession,
  markOfferedFavoriteThisSession,
} from './radioAgent';
import { rampYouTubeVolume } from './MagicalRadioAudio';

export const PRESERVED_RADIO_CHANNELS = [
  {
    id: 'yt_desert_caravan',
    label: 'Desert Caravan',
    videoId: 'lxG7-7SK7og',
    desc: 'Soothing Arabic ambient melody',
    icon: Music2,
    reply: 'Playing Desert Caravan now... Let the soothing Arabic melody calm your mind.',
  },
  {
    id: 'yt_gladiator_theme',
    label: 'Gladiator Theme',
    videoId: 'V2UonJbJmD0',
    desc: 'Relaxing ambient film score',
    icon: Disc3,
    reply: 'Playing Gladiator Theme now... Close your eyes and let the peaceful score ease your heart.',
  },
  {
    id: 'yt_etihad_boarding',
    label: 'Etihad Boarding Music',
    videoId: '1uC6t_wT_D0',
    desc: 'Calm meditative ambience (Bram Van Oost)',
    icon: Flower2,
    reply: 'Playing Etihad Boarding Music now... Feel the gentle waves of calm and focus.',
  },
  {
    id: 'yt_inception_time',
    label: 'Inception — Time',
    videoId: 'QGe0wLjJDqA',
    desc: 'Hans Zimmer emotional ambient journey',
    icon: Moon,
    reply: "Playing Inception — Time now... Let Hans Zimmer's timeless melody soothe your soul.",
  },
];

const MagicalRadioModal = ({
  isOpen,
  isCurrentRoom,
  radioPos,
  radioScale,
  onMouseDownHeader,
  onCycleScale,
  onClose,
  radioSubtitle,
  radioSpeaking,
  onSpeakStatus,
  activeChannel,
  setActiveChannel,
  activeLibraryTrackId,
  setActiveLibraryTrackId,
  playRetroClickSound,
}) => {
  const [moodInput, setMoodInput] = useState('');
  const [selectedChip, setSelectedChip] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.5);
  const [recentTrackIds, setRecentTrackIds] = useState(() => loadRecentTracks());
  const [favoriteItems, setFavoriteItems] = useState(() => loadFavoriteTracks());
  const [showFavoriteOffer, setShowFavoriteOffer] = useState(false);
  const [crisisState, setCrisisState] = useState(false);
  const [errorState, setErrorState] = useState(false);
  const [showHelplines, setShowHelplines] = useState(false);
  const [activeDynamicTrack, setActiveDynamicTrack] = useState(null); // { id, videoId, title, artist }

  const ytPlayerRef = useRef(null);
  const ytContainerRef = useRef(null);
  const ytFadeCancelRef = useRef(null);

  // Clean up YouTube player on unmount
  useEffect(() => {
    return () => {
      if (ytFadeCancelRef.current) ytFadeCancelRef.current();
      if (ytPlayerRef.current) {
        try { ytPlayerRef.current.destroy(); } catch {}
        ytPlayerRef.current = null;
      }
    };
  }, []);

  // Offer "Play something you liked before?" at most once per session when favorites exist
  useEffect(() => {
    if (isOpen && isCurrentRoom) {
      const favs = loadFavoriteTracks();
      setFavoriteItems(favs);
      if (favs.length > 0 && !hasOfferedFavoriteThisSession()) {
        setShowFavoriteOffer(true);
        markOfferedFavoriteThisSession();
      }
    }
  }, [isOpen, isCurrentRoom]);

  const fadeOutYouTube = (onDone = null) => {
    if (ytFadeCancelRef.current) {
      ytFadeCancelRef.current();
      ytFadeCancelRef.current = null;
    }
    const player = ytPlayerRef.current;
    if (!player) {
      if (onDone) onDone();
      return;
    }
    let currentVol = Math.round(musicVolume * 100);
    try {
      if (typeof player.getVolume === 'function') currentVol = player.getVolume();
    } catch {}

    ytFadeCancelRef.current = rampYouTubeVolume(player, currentVol, 0, 2000, () => {
      try { player.destroy(); } catch {}
      if (ytPlayerRef.current === player) ytPlayerRef.current = null;
      if (ytContainerRef.current) ytContainerRef.current.innerHTML = '';
      if (onDone) onDone();
    });
  };

  // Stop playback cleanly when leaving the room
  useEffect(() => {
    if (!isCurrentRoom) {
      setActiveDynamicTrack(null);
      fadeOutYouTube();
      setCrisisState(false);
      setErrorState(false);
      setShowHelplines(false);
    }
  }, [isCurrentRoom]);

  const activeYouTubeVideoId =
    activeChannel !== null
      ? PRESERVED_RADIO_CHANNELS[activeChannel]?.videoId
      : activeDynamicTrack?.videoId || null;

  // Unified YouTube player (handles the 4 preserved cards AND live .env LLM YouTube picks) with 2s fade-in/fade-out
  useEffect(() => {
    if (!isCurrentRoom || !activeYouTubeVideoId) {
      fadeOutYouTube();
      return;
    }

    let cancelled = false;
    const startChannelPlayer = () => {
      if (cancelled || !ytContainerRef.current) return;
      ytContainerRef.current.innerHTML = '';
      const div = document.createElement('div');
      div.id = 'palace-radio-player';
      ytContainerRef.current.appendChild(div);

      const videoId = activeYouTubeVideoId;

      const createYT = () => {
        if (cancelled) return;
        const player = new window.YT.Player('palace-radio-player', {
          height: '1',
          width: '1',
          videoId,
          playerVars: { autoplay: 1, loop: 1, playlist: videoId, controls: 0, mute: 0 },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              ytFadeCancelRef.current = rampYouTubeVolume(
                event.target,
                0,
                Math.round(musicVolume * 100),
                2000
              );
            },
          },
        });
        ytPlayerRef.current = player;
      };

      if (window.YT && window.YT.Player) {
        createYT();
      } else {
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          if (prev) prev();
          createYT();
        };
      }
    };

    if (ytPlayerRef.current) {
      fadeOutYouTube(() => startChannelPlayer());
    } else {
      startChannelPlayer();
    }

    return () => {
      cancelled = true;
    };
  }, [activeYouTubeVideoId, isCurrentRoom]);

  // Live volume sync
  useEffect(() => {
    if (ytPlayerRef.current && activeYouTubeVideoId && typeof ytPlayerRef.current.setVolume === 'function') {
      try {
        ytPlayerRef.current.setVolume(Math.round(musicVolume * 100));
      } catch {}
    }
  }, [musicVolume, activeYouTubeVideoId]);

  const isAnythingPlaying = activeChannel !== null || activeDynamicTrack !== null;

  const stopAllMusicSmoothly = (message = 'Music stopped. Take your time to rest. I am always here when you need me.') => {
    setErrorState(false);
    setActiveChannel(null);
    setActiveDynamicTrack(null);
    setActiveLibraryTrackId(null);
    fadeOutYouTube();
    if (message) onSpeakStatus(message);
  };

  const playDynamicYouTubePick = (result) => {
    setCrisisState(false);
    setErrorState(false);
    setShowHelplines(false);
    setShowFavoriteOffer(false);
    setActiveChannel(null);

    const trackId = `yt_${result.videoId}`;
    const updatedRecent = recordRecentTrack(trackId);
    setRecentTrackIds(updatedRecent);
    setActiveLibraryTrackId(trackId);

    const clampedVol = Math.min(1, Math.max(0.2, result.volume ?? musicVolume));
    setMusicVolume(clampedVol);
    setActiveDynamicTrack({
      id: trackId,
      videoId: result.videoId,
      title: result.title,
      artist: result.artist,
    });

    onSpeakStatus(result.message || `Now playing ${result.title}.`);
  };

  const handleTuneIn = async ({ overrideText = null, overrideChip = null } = {}) => {
    const queryText = (overrideText !== null ? overrideText : moodInput).trim();
    const chip = overrideChip !== null ? overrideChip : selectedChip;
    if (!queryText && !chip) return;
    if (isThinking) return;

    playRetroClickSound?.();
    setIsThinking(true);
    setErrorState(false);
    setShowFavoriteOffer(false);
    onSpeakStatus('Thinking about the right music for you...');

    try {
      const result = await pickMusic({
        userText: queryText,
        chosenMood: chip,
        recentTrackIds: recentTrackIds.slice(-3),
        tracks: [],
      });

      if (result.crisis) {
        setCrisisState(true);
        setErrorState(false);
        setShowHelplines(false);
        setActiveChannel(null);
        setActiveDynamicTrack(null);
        setActiveLibraryTrackId(null);
        fadeOutYouTube();
        onSpeakStatus(CRISIS_MESSAGE);
        return;
      }

      if (result.mode === 'youtube_live' && result.videoId) {
        playDynamicYouTubePick(result);
        return;
      }

      setErrorState(true);
      onSpeakStatus(
        result.message || "I didn't find any matching music right now. Please try another mood or pick a channel below."
      );
    } catch {
      setErrorState(true);
      onSpeakStatus('Sorry, I ran into an error while searching for music. Please try again or pick a channel below.');
    } finally {
      setIsThinking(false);
    }
  };

  const handleMoodChipClick = (chipLabel) => {
    if (isThinking) return;
    setSelectedChip(chipLabel);
    setMoodInput(chipLabel);
    handleTuneIn({ overrideText: chipLabel, overrideChip: chipLabel });
  };

  const handleSkipTrack = () => {
    if (isThinking) return;
    handleTuneIn({
      overrideText: moodInput.trim() || selectedChip || 'soulful calming acoustic instrumental',
      overrideChip: selectedChip,
    });
  };

  const handleStayQuiet = () => {
    playRetroClickSound?.();
    setActiveChannel(null);
    setActiveDynamicTrack(null);
    setActiveLibraryTrackId(null);
    fadeOutYouTube();
    onSpeakStatus('Sitting here quietly with you. Take all the time you need.');
  };

  const handlePlayLikedBefore = () => {
    playRetroClickSound?.();
    setShowFavoriteOffer(false);
    const fav = favoriteItems[favoriteItems.length - 1];
    if (!fav) return;

    const chIdx = PRESERVED_RADIO_CHANNELS.findIndex((c) => c.id === fav.id);
    if (chIdx !== -1) {
      setActiveDynamicTrack(null);
      setActiveLibraryTrackId(null);
      setActiveChannel(chIdx);
      onSpeakStatus(PRESERVED_RADIO_CHANNELS[chIdx].reply);
      return;
    }

    if (fav.videoId) {
      playDynamicYouTubePick({
        videoId: fav.videoId,
        title: fav.title || 'Saved Selection',
        artist: fav.artist || 'YouTube Royalty-Free',
        message: `Returning gently to ${fav.title || 'your saved sound'}, one you liked before.`,
        volume: musicVolume,
      });
    }
  };

  const activeFavoriteMeta = activeChannel !== null
    ? {
        id: PRESERVED_RADIO_CHANNELS[activeChannel].id,
        type: 'youtube',
        videoId: PRESERVED_RADIO_CHANNELS[activeChannel].videoId,
        title: PRESERVED_RADIO_CHANNELS[activeChannel].label,
        artist: PRESERVED_RADIO_CHANNELS[activeChannel].desc,
      }
    : activeDynamicTrack
      ? {
          id: activeDynamicTrack.id,
          type: 'youtube',
          videoId: activeDynamicTrack.videoId,
          title: activeDynamicTrack.title,
          artist: activeDynamicTrack.artist,
        }
      : null;

  const isCurrentFavorited = activeFavoriteMeta
    ? favoriteItems.some((f) => f.id === activeFavoriteMeta.id)
    : false;

  if (!isCurrentRoom || !isOpen) return null;

  return (
    <div
      style={{
        transform: `translate(calc(-50% + ${radioPos.x}px), ${radioPos.y}px) scale(${radioScale})`,
        transformOrigin: 'center center',
      }}
      className="absolute bottom-4 left-1/2 w-[94%] max-w-lg bg-[#161208]/95 border-4 border-yellow-400 text-yellow-100 p-3.5 font-mono shadow-[0_0_35px_rgba(251,191,36,0.35)] z-30 flex flex-col gap-2.5 rounded-none backdrop-blur-md transition-transform duration-75 select-none max-h-[88vh] overflow-y-auto"
    >
      {/* Hidden YouTube player container */}
      <div ref={ytContainerRef} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} />

      {/* Draggable Header */}
      <div
        onMouseDown={onMouseDownHeader}
        className="flex justify-between items-center border-b-2 border-yellow-500/40 pb-2 cursor-grab active:cursor-grabbing bg-amber-950/30 -mx-3.5 -mt-3.5 p-3 rounded-t-none"
        title="Click and drag to move this popup"
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-yellow-500/20 border border-yellow-400/60 flex items-center justify-center shadow-inner">
            <Radio className={`w-4 h-4 text-yellow-300 ${isAnythingPlaying ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-sm font-pixel-body text-yellow-300 tracking-wide drop-shadow">
                Magical Radio
              </h4>
              <span className="inline-flex items-center gap-0.5 text-[9px] bg-yellow-400/20 text-yellow-300 border border-yellow-400/40 px-1.5 py-0.5 font-mono">
                <GripVertical className="w-2.5 h-2.5" />
                Drag me
              </span>
            </div>
            <span className="text-[9px] text-amber-400/80 font-pixel-body flex items-center gap-1 mt-0.5">
              <Sparkles className="w-2.5 h-2.5 text-yellow-400" />
              your palace companion
            </span>
          </div>
        </div>

        {/* Size zoom, Voice replay, Esc - leave */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              playRetroClickSound?.();
              onCycleScale();
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-900/80 border border-yellow-400 hover:bg-yellow-500 hover:text-black text-yellow-200 font-pixel-body text-[10px] transition shadow-sm font-bold"
            title="Toggle panel zoom (100% -> 80% -> 65%)"
          >
            <Maximize2 className="w-3 h-3" />
            {Math.round(radioScale * 100)}%
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              playRetroClickSound?.();
              onSpeakStatus(radioSubtitle || "I'm here whenever you want gentle company.");
            }}
            className="p-1 bg-amber-950/80 border border-yellow-400 hover:bg-yellow-500 hover:text-black text-yellow-200 transition shadow-sm"
            title="Replay radio status voice"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              playRetroClickSound?.();
              onClose();
            }}
            className="px-2.5 py-0.5 bg-yellow-500 text-black border border-yellow-300 font-pixel-body text-[10px] font-bold hover:bg-yellow-400 transition shadow-sm"
          >
            Esc - leave
          </button>
        </div>
      </div>

      {/* Top Mood Text Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleTuneIn();
        }}
        className="flex gap-1.5"
      >
        <input
          type="text"
          value={moodInput}
          maxLength={200}
          disabled={isThinking}
          onChange={(e) => setMoodInput(e.target.value)}
          placeholder="How are you feeling? Or ask for a sound..."
          className="flex-1 bg-[#0e0b05] border-2 border-yellow-500/50 focus:border-yellow-400 text-yellow-100 placeholder-amber-500/60 px-2.5 py-1.5 text-[11px] font-pixel-body outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isThinking || (!moodInput.trim() && !selectedChip)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-yellow-500 hover:bg-yellow-400 disabled:bg-amber-950/60 disabled:text-amber-500/60 text-black border border-yellow-300 font-pixel-body text-[10px] font-bold transition"
        >
          {isThinking ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Tuning
            </>
          ) : (
            <>
              <Send className="w-3 h-3" />
              Tune in
            </>
          )}
        </button>
      </form>

      {/* 5 Quick-Tap Mood Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {MOOD_CHIPS.map((chip) => {
          const isSelected = selectedChip === chip;
          return (
            <button
              key={chip}
              type="button"
              disabled={isThinking}
              onClick={() => handleMoodChipClick(chip)}
              className={`px-2 py-0.5 text-[9.5px] font-pixel-body border transition disabled:opacity-50 ${
                isSelected
                  ? 'bg-yellow-500/25 border-yellow-400 text-yellow-200 font-bold'
                  : 'bg-amber-950/50 border-yellow-500/35 text-amber-200 hover:border-yellow-400 hover:bg-amber-900/50'
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* Once-per-session Saved Favorite Prompt */}
      {showFavoriteOffer && favoriteItems.length > 0 && !crisisState && (
        <div className="flex items-center justify-between bg-amber-950/60 border border-yellow-400/50 px-2.5 py-1.5 text-[10px] font-pixel-body">
          <span className="inline-flex items-center gap-1.5 text-yellow-200">
            <Heart className="w-3 h-3 text-yellow-300 fill-yellow-300/40" />
            Play something you liked before?
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handlePlayLikedBefore}
              className="px-2 py-0.5 bg-yellow-500 text-black font-bold text-[9.5px] hover:bg-yellow-400"
            >
              Play saved
            </button>
            <button
              type="button"
              onClick={() => setShowFavoriteOffer(false)}
              className="px-1.5 py-0.5 text-amber-300/80 hover:text-yellow-100 text-[9.5px]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Status Banner / Agent Message / Crisis Banner */}
      <div
        className={`border p-2 rounded-none text-center ${
          crisisState
            ? 'bg-amber-950/70 border-amber-400'
            : errorState
              ? 'bg-rose-950/45 border-amber-500/60'
              : 'bg-amber-950/40 border-yellow-500/30'
        }`}
      >
        <p className="text-[11px] font-semibold leading-relaxed font-pixel-body text-yellow-100">
          {radioSubtitle || "I'm here whenever you'd like a gentle sound."}
        </p>

        {activeDynamicTrack && !crisisState && (
          <div className="mt-1 flex items-center justify-center gap-2 text-[9.5px] text-amber-300/90 font-pixel-body">
            <Music className="w-3 h-3 text-yellow-300 shrink-0" />
            <span>
              {activeDynamicTrack.title} — {activeDynamicTrack.artist}
            </span>
          </div>
        )}

        {radioSpeaking && (
          <span className="text-[9px] text-yellow-300 font-bold uppercase tracking-wider animate-pulse mt-0.5 block font-pixel-body">
            speaking...
          </span>
        )}

        {/* Crisis Helpline & Quiet Stay Actions */}
        {crisisState && (
          <div className="mt-2 pt-2 border-t border-amber-500/30 flex flex-col gap-2">
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setShowHelplines((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-yellow-500 text-black font-pixel-body text-[10px] font-bold hover:bg-yellow-400 border border-yellow-300"
              >
                <Phone className="w-3 h-3" />
                {showHelplines ? 'Hide helplines' : 'View helplines'}
              </button>
              <button
                type="button"
                onClick={handleStayQuiet}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-950 text-amber-100 border border-yellow-500/50 font-pixel-body text-[10px] hover:border-yellow-400"
              >
                Stay in quiet space
              </button>
            </div>

            {showHelplines && (
              <div className="bg-[#0e0b05] border border-yellow-500/40 p-2 text-left text-[9.5px] font-pixel-body space-y-1">
                {CRISIS_HELPLINES.map((h) => (
                  <div key={h.region} className="flex items-start gap-1.5 text-yellow-100">
                    <ShieldAlert className="w-3 h-3 text-yellow-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-yellow-300">{h.region}:</strong> {h.name} — {h.contact}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Preserved 4 Channel Cards (NEVER removed) */}
      <div className="grid grid-cols-2 gap-2 pt-1 border-t-2 border-yellow-500/20">
        {PRESERVED_RADIO_CHANNELS.map((ch, i) => {
          const isActive = activeChannel === i;
          const IconComponent = ch.icon;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                playRetroClickSound?.();
                setCrisisState(false);
                setErrorState(false);
                setShowHelplines(false);
                setShowFavoriteOffer(false);
                if (isActive) {
                  stopAllMusicSmoothly("Okay, I'll fade the music out. Let me know when you want to listen again.");
                } else {
                  setActiveDynamicTrack(null);
                  setActiveLibraryTrackId(null);
                  setActiveChannel(i);
                  setRecentTrackIds(recordRecentTrack(ch.id));
                  onSpeakStatus(ch.reply);
                }
              }}
              style={{
                borderColor: isActive ? '#facc15' : 'rgba(234, 179, 8, 0.4)',
                backgroundColor: isActive ? 'rgba(250, 204, 21, 0.18)' : 'rgba(30, 24, 13, 0.85)',
              }}
              className={`relative flex flex-col items-start gap-1 px-2.5 py-1.5 border-2 text-left transition-all duration-200 rounded-none hover:border-yellow-400 hover:bg-amber-900/40 ${
                isActive ? 'ring-2 ring-yellow-400/80 shadow-[0_0_12px_rgba(250,204,21,0.25)]' : ''
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold font-pixel-body" style={{ color: isActive ? '#fef08a' : '#fde047' }}>
                <IconComponent className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                {ch.label}
              </span>
              <span className="text-[8.5px] font-pixel-body leading-tight" style={{ color: isActive ? '#fef3c7' : '#d97706' }}>
                {ch.desc}
              </span>
              {isActive && (
                <span className="absolute top-1 right-1.5 inline-flex items-center gap-1 text-[8px] text-yellow-300 font-bold font-pixel-body animate-pulse">
                  <Music2 className="w-2.5 h-2.5" />
                  PLAYING
                </span>
              )}
              {isActive && (
                <div className="flex gap-0.5 mt-0.5">
                  {[1, 2, 3, 4, 5].map((b) => (
                    <div
                      key={b}
                      className="w-0.5 rounded-sm animate-pulse"
                      style={{
                        height: `${5 + ((b * 3) % 7)}px`,
                        backgroundColor: '#facc15',
                        animationDelay: `${b * 0.1}s`,
                      }}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Now Playing Action Row: Skip/Another + Favorite + Stop */}
      {isAnythingPlaying && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isThinking}
            onClick={handleSkipTrack}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1 bg-amber-950/90 border-2 border-yellow-500/70 text-yellow-200 font-pixel-body text-[10.5px] hover:bg-amber-900 hover:border-yellow-400 transition font-bold"
          >
            <SkipForward className="w-3.5 h-3.5" />
            Skip / Another
          </button>

          {activeFavoriteMeta && (
            <button
              type="button"
              onClick={() => {
                playRetroClickSound?.();
                setFavoriteItems(toggleFavoriteTrack(activeFavoriteMeta));
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 border-2 font-pixel-body text-[10.5px] transition ${
                isCurrentFavorited
                  ? 'bg-yellow-500/25 border-yellow-400 text-yellow-200'
                  : 'bg-amber-950/80 border-yellow-500/50 text-amber-200 hover:border-yellow-400'
              }`}
              title={isCurrentFavorited ? 'Remove from saved favorites' : 'Save this track to favorites'}
            >
              <Heart className={`w-3.5 h-3.5 ${isCurrentFavorited ? 'fill-yellow-300 text-yellow-300' : ''}`} />
              {isCurrentFavorited ? 'Saved' : 'Save'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playRetroClickSound?.();
              stopAllMusicSmoothly();
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1 bg-rose-950/80 border-2 border-yellow-500/80 text-yellow-200 font-pixel-body text-[10.5px] hover:bg-rose-900 transition font-bold shadow-md"
          >
            <Square className="w-3 h-3 fill-current" />
            STOP MUSIC
          </button>
        </div>
      )}

      {/* Clean Music Volume Control */}
      <div className="border-t border-yellow-500/25 pt-1.5">
        <label className="flex items-center gap-2 text-[9.5px] font-pixel-body text-amber-300/90">
          <Music2 className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
          <span className="shrink-0">Volume</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={musicVolume}
            onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
            className="w-full accent-yellow-400 cursor-pointer h-1.5"
          />
          <span className="w-8 text-right text-yellow-200">{Math.round(musicVolume * 100)}%</span>
        </label>
      </div>

      {/* Footer Note */}
      <p className="text-[8.5px] text-amber-400/70 font-pixel-body text-center border-t border-yellow-500/15 pt-1">
        {RADIO_FOOTER_NOTE}
      </p>
    </div>
  );
};

export default MagicalRadioModal;
