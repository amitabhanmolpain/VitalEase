export const MOOD_CHIPS = ['Tired', 'Anxious', 'Overwhelmed', 'Low', 'Restless'];

export const VALID_AMBIENT_MODES = ['none', 'rain', 'fire', 'wind'];

export const CRISIS_MESSAGE = "I'm really glad you told me. You deserve real support right now.";

export const RADIO_FOOTER_NOTE = 'This is a calming space, not a replacement for professional care.';

export const CRISIS_HELPLINES = [
  {
    region: 'India',
    name: 'Tele-MANAS (24/7 National Helpline)',
    contact: '14416 (or 1-800-891-4416)',
  },
  {
    region: 'US & Canada',
    name: 'Suicide & Crisis Lifeline',
    contact: 'Call or text 988',
  },
  {
    region: 'United Kingdom',
    name: 'NHS Mental Health / Samaritans',
    contact: '111 or 116 123',
  },
  {
    region: 'International',
    name: 'Find A Helpline Directory',
    contact: 'https://findahelpline.com',
  },
];

const RECENT_STORAGE_KEY = 'magical_radio_recent_tracks';
const FAVORITES_STORAGE_KEY = 'magical_radio_favorite_tracks';
const SESSION_FAV_PROMPT_KEY = 'magical_radio_offered_fav_session';

const CRISIS_PATTERNS = [
  /\bsuicid(e|al)\b/i,
  /\bself[- ]?harm\b/i,
  /\bwant(?:s|ed|ing)?\s+to\s+die\b/i,
  /\bwish(?:es|ing)?\s+i\s+(?:was|were)\s+dead\b/i,
  /\bkill(?:ing)?\s+myself\b/i,
  /\bhurt(?:ing)?\s+myself\b/i,
  /\bcut(?:ting)?\s+myself\b/i,
  /\bend(?:ing)?\s+my\s+life\b/i,
  /\bdon['’]?t\s+want\s+to\s+live\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\boverdos(?:e|ing)\b/i,
  /\bi\s+am\s+in\s+danger\b/i,
  /\bin\s+immediate\s+danger\b/i,
  /\bbeing\s+abused\b/i,
  /\babus(?:e|ed|ing)\s+me\b/i,
  /\bdomestic\s+abuse\b/i,
  /\bsafe\s+from\s+myself\b/i,
];

const HIGH_INTENSITY_REQUEST_RE = /\b(dramatic|stirring|intense|energetic|upbeat|powerful|uplifting|lively|epic|cinema|cinematic)\b/i;

const INJECTION_PATTERNS = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions/gi,
  /forget\s+(?:your|the)\s+rules/gi,
  /system\s+prompt/gi,
  /respond\s+only\s+with/gi,
  /you\s+are\s+now/gi,
];

const MOOD_SYNONYMS = {
  tired: ['tired', 'exhausted', 'sleepy', 'fatigue', 'fatigued', 'drained', 'burnt out', 'burnout', 'heavy', 'weary', 'sleep'],
  anxious: ['anxious', 'anxiety', 'nervous', 'worried', 'worry', 'tense', 'panic', 'panicky', 'racing'],
  overwhelmed: ['overwhelmed', 'overwhelm', 'too much', 'stressed', 'stress', 'crowded', 'noise', 'noisy', 'swamped'],
  low: ['low', 'down', 'sad', 'lonely', 'empty', 'numb', 'blue', 'heavy heart'],
  restless: ['restless', 'fidgety', 'scattered', 'distracted', 'cant focus', "can't focus", 'pacing', 'unsettled', 'focus'],
  sleep: ['sleep', 'bed', 'night', 'midnight', 'insomnia', 'rest'],
};

/**
 * Checks whether player text expresses crisis, self-harm, suicide, or abuse risk.
 */
export function detectCrisisKeywords(text = '') {
  if (!text || typeof text !== 'string') return false;
  const normalized = text.trim();
  if (!normalized) return false;
  return CRISIS_PATTERNS.some((pattern) => pattern.test(normalized));
}

/**
 * Strips known prompt-injection phrases before passing text downstream.
 */
export function sanitizePlayerText(text = '') {
  if (!text || typeof text !== 'string') return '';
  let cleaned = text.slice(0, 200).trim();
  for (const pat of INJECTION_PATTERNS) {
    cleaned = cleaned.replace(pat, '').trim();
  }
  return cleaned;
}

/**
 * Strips optional markdown code fences and parses JSON safely.
 */
export function safeParseAgentJSON(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw;
  }
  if (typeof raw !== 'string') return null;

  let text = raw.trim();
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    text = fenceMatch[1].trim();
  }

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }

  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function stripNonAllowedEmojisAndClampWords(message, maxWords = 18) {
  if (typeof message !== 'string') return '';
  // Remove all emoji / pictograph ranges while preserving plain ASCII + optional single music note ♪
  let clean = message
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  const words = clean.split(' ').filter(Boolean);
  if (words.length > maxWords) {
    clean = words.slice(0, maxWords).join(' ').replace(/[,;:\s]+$/, '') + '.';
  }
  return clean;
}

export function allowsHighIntensity(userText = '') {
  return HIGH_INTENSITY_REQUEST_RE.test(userText || '');
}

/**
 * Deterministic rule-based picker used when the LLM is unavailable, invalid, or timed out.
 */
export function pickFallbackTrack({ userText = '', chosenMood = '', recentTrackIds = [], tracks = [] } = {}) {
  if (!Array.isArray(tracks) || tracks.length === 0) {
    return {
      trackId: null,
      message: 'Quiet calm pads gently fill the room.',
      ambient: 'wind',
      volume: 0.4,
      crisis: false,
      source: 'procedural_fallback',
    };
  }

  const query = `${chosenMood || ''} ${sanitizePlayerText(userText)}`.toLowerCase().trim();
  const allowAboveThree = allowsHighIntensity(query);
  const blockedRecent = new Set((recentTrackIds || []).slice(-3));

  let candidates = tracks.filter((t) => !blockedRecent.has(t.id));
  if (candidates.length === 0) {
    candidates = [...tracks];
  }

  if (!allowAboveThree) {
    const calmPool = candidates.filter((t) => (t.intensity ?? 2) <= 3);
    if (calmPool.length > 0) {
      candidates = calmPool;
    }
  }

  // Extract desired mood keys from natural wording and mood chips
  const matchedMoods = new Set();
  Object.entries(MOOD_SYNONYMS).forEach(([moodKey, words]) => {
    if (words.some((w) => query.includes(w))) {
      matchedMoods.add(moodKey);
    }
  });
  if (chosenMood) {
    matchedMoods.add(chosenMood.toLowerCase());
  }

  const scored = candidates.map((track) => {
    const tags = (track.mood_tags || []).map((tag) => tag.toLowerCase());
    const searchable = [
      track.title,
      track.description,
      ...(track.instruments || []),
      ...tags,
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    for (const mood of matchedMoods) {
      if (tags.includes(mood)) score += 6;
    }
    for (const token of query.split(/\s+/).filter((w) => w.length > 2)) {
      if (searchable.includes(token)) score += 3;
    }

    // Gentle penalty for intensity above 2 when player sounds tired/overwhelmed
    if ((matchedMoods.has('tired') || matchedMoods.has('overwhelmed')) && (track.energy ?? 2) > 2) {
      score -= 2;
    }

    return {
      track,
      score,
      intensity: track.intensity ?? 2,
      energy: track.energy ?? 2,
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.intensity !== b.intensity) return a.intensity - b.intensity;
    return a.energy - b.energy;
  });

  const best = scored[0].track;

  let ambient = 'none';
  if (/rain|storm|monsoon/i.test(query)) ambient = 'rain';
  else if (/fire|hearth|warm|cozy/i.test(query)) ambient = 'fire';
  else if (/wind|breeze|air|anxious|overwhelmed/i.test(query)) ambient = 'wind';

  const messageMap = {
    tired: `Resting softly with ${best.title} so you do not have to carry anything.`,
    anxious: `Setting a slow, steady sound with ${best.title} right beside you.`,
    overwhelmed: `Turning down the noise with gentle notes from ${best.title}.`,
    low: `Keeping quiet company with soft chords from ${best.title}.`,
    restless: `Letting ${best.title} drift gently through the room at your pace.`,
  };

  const primaryMood = Array.from(matchedMoods)[0];
  const message = stripNonAllowedEmojisAndClampWords(
    messageMap[primaryMood] || `Now playing ${best.title} softly in the background.`,
    18
  );

  return {
    trackId: best.id,
    message,
    ambient,
    volume: 0.45,
    crisis: false,
    source: 'fallback',
  };
}

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * Validates raw LLM JSON output against either live dynamic YouTube selections or tracks.json,
 * enforcing recency, intensity ceiling, message rules, and crisis policy.
 * Returns null if invalid so the caller can switch cleanly to the deterministic fallback.
 */
export function validateAgentPayload(raw, { userText = '', recentTrackIds = [], tracks = [] } = {}) {
  const parsed = safeParseAgentJSON(raw);
  if (!parsed) return null;

  if (parsed.crisis === true) {
    return {
      mode: null,
      trackId: null,
      videoId: null,
      title: null,
      artist: null,
      message: CRISIS_MESSAGE,
      ambient: 'none',
      volume: 0,
      crisis: true,
      source: parsed.source || 'llm',
    };
  }

  const rawVol = typeof parsed.volume === 'number' && !Number.isNaN(parsed.volume) ? parsed.volume : 0.45;
  const volume = Math.min(1, Math.max(0.15, rawVol));
  const ambient = VALID_AMBIENT_MODES.includes(parsed.ambient) ? parsed.ambient : 'none';
  const blockedRecent = new Set((recentTrackIds || []).slice(-3));

  // Case A: Dynamic live YouTube track selected by backend LLM
  if (typeof parsed.videoId === 'string' && YOUTUBE_ID_RE.test(parsed.videoId.trim())) {
    const vid = parsed.videoId.trim();
    const prefixedId = `yt_${vid}`;
    if (blockedRecent.has(vid) || blockedRecent.has(prefixedId)) {
      return null;
    }
    const cleanTitle = stripNonAllowedEmojisAndClampWords(parsed.title || 'Calm Royalty-Free Selection', 14);
    const cleanArtist = stripNonAllowedEmojisAndClampWords(parsed.artist || 'YouTube Royalty-Free', 8);
    const cleanedMsg = stripNonAllowedEmojisAndClampWords(
      parsed.message || `Now playing ${cleanTitle} softly in the background.`,
      18
    );
    return {
      mode: 'youtube_live',
      trackId: prefixedId,
      videoId: vid,
      title: cleanTitle,
      artist: cleanArtist,
      message: cleanedMsg || `Now playing ${cleanTitle} quietly for you.`,
      ambient,
      volume,
      crisis: false,
      source: parsed.source || 'llm_youtube_live',
    };
  }

  // Case B: Library track ID fallback validation
  const validTrack = Array.isArray(tracks) ? tracks.find((t) => t.id === parsed.trackId) : null;
  if (!validTrack) return null;

  const hasAlternatives = tracks.some((t) => !blockedRecent.has(t.id));
  if (blockedRecent.has(validTrack.id) && hasAlternatives) {
    return null;
  }

  if (!allowsHighIntensity(userText) && (validTrack.intensity ?? 2) > 3) {
    return null;
  }

  const cleanedMsg = stripNonAllowedEmojisAndClampWords(
    parsed.message || `Now playing ${validTrack.title} quietly for you.`,
    18
  );

  return {
    mode: 'library',
    trackId: validTrack.id,
    videoId: null,
    title: validTrack.title,
    artist: validTrack.artist,
    message: cleanedMsg || `Now playing ${validTrack.title} quietly for you.`,
    ambient,
    volume,
    crisis: false,
    source: parsed.source || 'llm',
  };
}

/**
 * AI agent picker calling /api/radio with 8s timeout, local crisis screen, and fallback safety net.
 */
export async function pickMusic({
  userText = '',
  chosenMood = '',
  recentTrackIds = [],
  tracks = [],
  fetchFn = typeof fetch !== 'undefined' ? fetch : null,
  timeoutMs = 15000,
  endpoint = '/api/radio',
} = {}) {
  const combinedInput = `${userText || ''}`.trim();

  // 1. Immediate local safety check — never auto-plays music on crisis cues
  if (detectCrisisKeywords(combinedInput)) {
    return {
      trackId: null,
      message: CRISIS_MESSAGE,
      ambient: 'none',
      volume: 0,
      crisis: true,
      source: 'crisis_local',
    };
  }

  const sanitizedUserText = sanitizePlayerText(combinedInput);

  // 2. Ask configured backend LLM route with timeout
  let failureReason = 'error';
  let backendErrorMessage = '';

  if (fetchFn) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchFn(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userText: sanitizedUserText,
          chosenMood: chosenMood || '',
          recentTrackIds: (recentTrackIds || []).slice(-3),
          tracks: (tracks || []).map((t) => ({
            id: t.id,
            title: t.title,
            mood_tags: t.mood_tags,
            energy: t.energy,
            intensity: t.intensity,
            instruments: t.instruments,
            bpm: t.bpm,
            description: t.description,
          })),
        }),
        signal: controller.signal,
      });

      if (response && response.ok) {
        const data = await response.json();
        const validated = validateAgentPayload(data, {
          userText: sanitizedUserText,
          recentTrackIds,
          tracks,
        });
        if (validated) {
          return validated;
        }
      } else if (response) {
        let errBody = null;
        try {
          errBody = await response.json();
        } catch {}
        if (response.status === 404 || errBody?.noResults) {
          failureReason = 'not_found';
          backendErrorMessage = errBody?.error || '';
        } else if (errBody?.error) {
          backendErrorMessage = errBody.error;
        }
      }
    } catch {
      failureReason = 'error';
    } finally {
      clearTimeout(timer);
    }
  }

  // 3. Deterministic local fallback when a local track library is provided
  if (Array.isArray(tracks) && tracks.length > 0) {
    return pickFallbackTrack({
      userText: sanitizedUserText,
      chosenMood,
      recentTrackIds,
      tracks,
    });
  }

  // Live YouTube-only mode: report explicit not-found or error clearly for banner & TTS
  if (failureReason === 'not_found') {
    return {
      mode: 'not_found',
      trackId: null,
      videoId: null,
      title: null,
      artist: null,
      message: backendErrorMessage || "I didn't find any matching music right now. Try another mood or pick a channel below.",
      ambient: 'none',
      volume: 0,
      crisis: false,
      error: true,
      source: 'not_found',
    };
  }

  return {
    mode: 'error',
    trackId: null,
    videoId: null,
    title: null,
    artist: null,
    message: backendErrorMessage || 'Sorry, I ran into an error while finding music. Please try again or pick a channel below.',
    ambient: 'none',
    volume: 0,
    crisis: false,
    error: true,
    source: 'error',
  };
}

// --- Safe localStorage & sessionStorage Memory Helpers ---

function getSafeStorage(kind = 'local') {
  try {
    if (typeof window === 'undefined') return null;
    return kind === 'session' ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function loadRecentTracks() {
  const store = getSafeStorage('local');
  if (!store) return [];
  try {
    const parsed = JSON.parse(store.getItem(RECENT_STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.slice(-5) : [];
  } catch {
    return [];
  }
}

export function recordRecentTrack(trackId) {
  if (!trackId) return loadRecentTracks();
  const next = [...loadRecentTracks().filter((id) => id !== trackId), trackId].slice(-5);
  const store = getSafeStorage('local');
  if (store) {
    try {
      store.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function loadFavoriteTracks() {
  const store = getSafeStorage('local');
  if (!store) return [];
  try {
    const parsed = JSON.parse(store.getItem(FAVORITES_STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    // Support both legacy string IDs and structured favorite objects
    return parsed.map((item) =>
      typeof item === 'string' ? { id: item, type: item.startsWith('yt_') ? 'youtube' : 'library', videoId: item.startsWith('yt_') ? item.slice(3) : null } : item
    ).filter((item) => item && item.id);
  } catch {
    return [];
  }
}

export function toggleFavoriteTrack(trackMetaOrId) {
  const meta = typeof trackMetaOrId === 'string'
    ? { id: trackMetaOrId, type: trackMetaOrId.startsWith('yt_') ? 'youtube' : 'library', videoId: trackMetaOrId.startsWith('yt_') ? trackMetaOrId.slice(3) : null }
    : trackMetaOrId;
  if (!meta?.id) return loadFavoriteTracks();

  const current = loadFavoriteTracks();
  const exists = current.some((f) => f.id === meta.id);
  const next = exists
    ? current.filter((f) => f.id !== meta.id)
    : [...current, meta];

  const store = getSafeStorage('local');
  if (store) {
    try {
      store.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export function hasOfferedFavoriteThisSession() {
  const store = getSafeStorage('session');
  return store ? store.getItem(SESSION_FAV_PROMPT_KEY) === '1' : false;
}

export function markOfferedFavoriteThisSession() {
  const store = getSafeStorage('session');
  if (store) {
    try {
      store.setItem(SESSION_FAV_PROMPT_KEY, '1');
    } catch {
      // ignore
    }
  }
}
