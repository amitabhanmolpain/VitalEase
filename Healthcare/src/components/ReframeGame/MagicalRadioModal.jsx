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
    id: 'yt_almost_new_cc',
    label: 'Almost New (CC-BY)',
    videoId: 'oVjq0rlMRYk',
    desc: 'Kevin MacLeod · Royalty-free peaceful piano',
    icon: Music2,
    reply: 'Playing Almost New by Kevin MacLeod... Let this gentle royalty-free piano calm your mind.',
  },
  {
    id: 'yt_meditation_impromptu_cc',
    label: 'Meditation Impromptu (CC-BY)',
    videoId: 'jZe2FIo5eq8',
    desc: 'Kevin MacLeod · Creative Commons calm ambient',
    icon: Flower2,
    reply: 'Playing Meditation Impromptu now... Rest in this soft Creative Commons soundscape.',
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
      className="absolute bottom-5 left-1/2 w-[94%] max-w-lg rounded-2xl bg-gradient-to-b from-[#21170b]/95 via-[#171108]/95 to-[#100b05]/98 border-2 border-amber-400/80 text-amber-50 p-4 font-mono shadow-[0_24px_65px_rgba(0,0,0,0.75),0_0_45px_rgba(251,191,36,0.22)] z-30 flex flex-col gap-3 backdrop-blur-xl transition-transform duration-75 select-none max-h-[88vh] overflow-y-auto"
    >
      {/* Hidden YouTube player container */}
      <div ref={ytContainerRef} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }} />

      {/* Draggable Header */}
      <div
        onMouseDown={onMouseDownHeader}
        className="flex justify-between items-center border-b border-amber-400/25 pb-3 cursor-grab active:cursor-grabbing bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-transparent -mx-4 -mt-4 px-4 pt-3.5 rounded-t-2xl"
        title="Click and drag to move this popup"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400/30 to-yellow-600/20 border border-amber-300/60 flex items-center justify-center shadow-[0_0_16px_rgba(251,191,36,0.25)]">
            <Radio className={`w-4 h-4 text-amber-300 ${isAnythingPlaying ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-base font-pixel-body text-amber-200 tracking-wide drop-shadow">
                Magical Radio
              </h4>
              <span className="inline-flex items-center gap-0.5 text-[9px] rounded-full bg-amber-400/15 text-amber-200 border border-amber-400/35 px-2 py-0.5 font-mono">
                <GripVertical className="w-2.5 h-2.5" />
                Drag
              </span>
            </div>
            <span className="text-[10px] text-amber-300/75 font-pixel-body flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-amber-300" />
              Palace Suite · Your Calm Companion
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
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#271b0d] border border-amber-400/50 hover:bg-amber-400 hover:text-[#171108] text-amber-200 font-pixel-body text-[11px] transition font-bold"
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
            className="p-1.5 rounded-lg bg-[#271b0d] border border-amber-400/50 hover:bg-amber-400 hover:text-[#171108] text-amber-200 transition"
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
            className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-400 text-[#171108] border border-amber-200 font-pixel-body text-[11px] font-bold hover:from-amber-300 hover:to-yellow-300 transition shadow-sm"
          >
            Esc · leave
          </button>
        </div>
      </div>

      {/* Top Mood Text Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleTuneIn();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={moodInput}
          maxLength={200}
          disabled={isThinking}
          onChange={(e) => setMoodInput(e.target.value)}
          placeholder="How are you feeling? Or ask for a sound..."
          className="flex-1 rounded-xl bg-[#0e0a05] border border-amber-400/40 focus:border-amber-300 text-amber-50 placeholder-amber-300/45 px-3 py-2 text-xs font-pixel-body outline-none disabled:opacity-60 transition"
        />
        <button
          type="submit"
          disabled={isThinking || (!moodInput.trim() && !selectedChip)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 disabled:from-amber-950/60 disabled:to-amber-950/60 disabled:text-amber-500/50 text-[#171108] border border-amber-300 font-pixel-body text-xs font-bold transition shadow-sm"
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

      {/* Quick-Tap Mood Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {MOOD_CHIPS.map((chip) => {
          const isSelected = selectedChip === chip;
          return (
            <button
              key={chip}
              type="button"
              disabled={isThinking}
              onClick={() => handleMoodChipClick(chip)}
              className={`px-3 py-1 rounded-full text-[11px] font-pixel-body border transition disabled:opacity-50 ${
                isSelected
                  ? 'bg-amber-400/25 border-amber-300 text-amber-100 font-bold shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                  : 'bg-[#21170c]/80 border-amber-400/30 text-amber-200/85 hover:border-amber-300/80 hover:bg-amber-900/40'
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* Once-per-session Saved Favorite Prompt */}
      {showFavoriteOffer && favoriteItems.length > 0 && !crisisState && (
        <div className="flex items-center justify-between rounded-xl bg-amber-950/60 border border-amber-400/45 px-3 py-2 text-[11px] font-pixel-body">
          <span className="inline-flex items-center gap-1.5 text-amber-100">
            <Heart className="w-3.5 h-3.5 text-amber-300 fill-amber-300/40" />
            Play something you liked before?
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handlePlayLikedBefore}
              className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-[#171108] font-bold text-[10px] hover:bg-amber-300"
            >
              Play saved
            </button>
            <button
              type="button"
              onClick={() => setShowFavoriteOffer(false)}
              className="px-2 py-0.5 text-amber-300/80 hover:text-amber-100 text-[10px]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Status Banner / Agent Message / Crisis Banner */}
      <div
        className={`rounded-xl border px-3.5 py-2.5 text-center ${
          crisisState
            ? 'bg-amber-950/70 border-amber-400'
            : errorState
              ? 'bg-rose-950/45 border-amber-500/60'
              : 'bg-[#120d06]/90 border-amber-400/25'
        }`}
      >
        <p className="text-xs font-semibold leading-relaxed font-pixel-body text-amber-50">
          {radioSubtitle || "I'm here whenever you'd like a gentle sound."}
        </p>

        {activeDynamicTrack && !crisisState && (
          <div className="mt-1.5 inline-flex items-center justify-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-[10px] text-amber-200 font-pixel-body">
            <Music className="w-3 h-3 text-amber-300 shrink-0" />
            <span>
              {activeDynamicTrack.title} — {activeDynamicTrack.artist}
            </span>
          </div>
        )}

        {radioSpeaking && (
          <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider animate-pulse mt-1 block font-pixel-body">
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
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400 text-[#171108] font-pixel-body text-[11px] font-bold hover:bg-amber-300 border border-amber-200"
              >
                <Phone className="w-3 h-3" />
                {showHelplines ? 'Hide helplines' : 'View helplines'}
              </button>
              <button
                type="button"
                onClick={handleStayQuiet}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-950 text-amber-100 border border-amber-400/50 font-pixel-body text-[11px] hover:border-amber-300"
              >
                Stay in quiet space
              </button>
            </div>

            {showHelplines && (
              <div className="rounded-lg bg-[#0e0b05] border border-amber-400/35 p-2.5 text-left text-[10px] font-pixel-body space-y-1">
                {CRISIS_HELPLINES.map((h) => (
                  <div key={h.region} className="flex items-start gap-1.5 text-amber-100">
                    <ShieldAlert className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-amber-300">{h.region}:</strong> {h.name} — {h.contact}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Curated 2 Non-Copyrighted Palace Channels (Creative Commons CC-BY) */}
      <div>
        <p className="text-[10px] uppercase tracking-widest text-amber-300/70 font-bold mb-1.5">
          Featured Palace Picks
        </p>
        <div className="grid grid-cols-2 gap-2.5">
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
                className={`relative flex flex-col items-start gap-1.5 p-3 rounded-xl border text-left transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-br from-amber-400/25 via-amber-500/15 to-[#21170b] border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                    : 'bg-[#1c140a]/90 border-amber-400/30 hover:border-amber-300/80 hover:bg-[#261b0e]'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center border ${
                    isActive ? 'bg-amber-400/25 border-amber-300 text-amber-200' : 'bg-[#2a1d0f] border-amber-400/30 text-amber-300'
                  }`}>
                    <IconComponent className="w-3.5 h-3.5" />
                  </div>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/60 text-[9px] text-amber-200 font-bold uppercase tracking-wider animate-pulse">
                      Playing
                    </span>
                  )}
                </div>

                <span className="text-xs font-bold font-pixel-body text-amber-100 leading-tight mt-0.5">
                  {ch.label}
                </span>
                <span className="text-[10px] font-pixel-body leading-snug text-amber-200/70">
                  {ch.desc}
                </span>

                {isActive && (
                  <div className="flex items-end gap-0.5 h-3 mt-0.5">
                    {[1, 2, 3, 4, 5].map((b) => (
                      <div
                        key={b}
                        className="w-1 rounded-full bg-amber-300 animate-pulse"
                        style={{
                          height: `${5 + ((b * 3) % 7)}px`,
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
      </div>

      {/* Now Playing Action Row: Skip/Another + Favorite + Stop */}
      {isAnythingPlaying && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isThinking}
            onClick={handleSkipTrack}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-[#251a0d] border border-amber-400/50 text-amber-100 font-pixel-body text-xs hover:bg-[#312211] hover:border-amber-300 transition font-bold"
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
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border font-pixel-body text-xs transition ${
                isCurrentFavorited
                  ? 'bg-amber-400/25 border-amber-300 text-amber-100 font-bold'
                  : 'bg-[#251a0d] border-amber-400/40 text-amber-200 hover:border-amber-300'
              }`}
              title={isCurrentFavorited ? 'Remove from saved favorites' : 'Save this track to favorites'}
            >
              <Heart className={`w-3.5 h-3.5 ${isCurrentFavorited ? 'fill-amber-300 text-amber-300' : ''}`} />
              {isCurrentFavorited ? 'Saved' : 'Save'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playRetroClickSound?.();
              stopAllMusicSmoothly();
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-rose-950/80 border border-rose-400/60 text-rose-100 font-pixel-body text-xs hover:bg-rose-900 transition font-bold"
          >
            <Square className="w-3 h-3 fill-current" />
            Stop Music
          </button>
        </div>
      )}

      {/* Clean Music Volume Control */}
      <div className="border-t border-amber-400/20 pt-2">
        <label className="flex items-center gap-2.5 text-[11px] font-pixel-body text-amber-200/85">
          <Music2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="shrink-0">Volume</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={musicVolume}
            onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer h-1.5"
          />
          <span className="w-9 text-right text-amber-200 font-bold">{Math.round(musicVolume * 100)}%</span>
        </label>
      </div>

      {/* Footer Note */}
      <p className="text-[10px] text-amber-300/60 font-pixel-body text-center border-t border-amber-400/15 pt-1.5">
        {RADIO_FOOTER_NOTE}
      </p>
    </div>
  );
};

export default MagicalRadioModal;
