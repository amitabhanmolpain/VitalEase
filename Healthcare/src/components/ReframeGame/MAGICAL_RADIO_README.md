# Magical Radio (Reflection Room — Palace Suite)

Gentle AI-assisted music companion inside the Palace Suite (`ReframeGame.jsx` -> `MagicalRadioModal.jsx`).

## Files
- UI Modal: `Healthcare/src/components/ReframeGame/MagicalRadioModal.jsx`
- Audio & Ambient Synth Engine: `Healthcare/src/components/ReframeGame/MagicalRadioAudio.js`
- Mood Picker, Validation, Memory & Crisis Agent: `Healthcare/src/components/ReframeGame/radioAgent.js`
- Seed Music Library: `Healthcare/src/data/tracks.json`
- Local MP3 Drop Folder: `Healthcare/public/assets/music/`
- Backend Route (`/api/radio`): `backend/app/routes/radio_routes.py`
- Unit Tests: `Healthcare/src/components/ReframeGame/radioAgent.test.mjs`

## Preserved Tracks
Your original 4 Reflection Room channel cards (**Desert Caravan**, **Gladiator Theme**, **Etihad Boarding Music**, **Inception — Time**) remain intact inside the Magical Radio modal with crisp Lucide icons (emojis removed) and 2-second fade-in/fade-out transitions.

## How Real-Time YouTube + `.env` LLM Selection Works
1. When the player enters a mood or taps a quick chip (`Tired`, `Anxious`, `Overwhelmed`, `Low`, `Restless`), `POST /api/radio` screens for crisis keywords first.
2. Otherwise it queries live YouTube search for royalty-free/no-copyright calm music matching the player's mood and verifies embeddability (`youtube.com/oembed`) in parallel.
3. The backend passes the live candidates to the LLM configured in `backend/.env` (`RADIO_LLM_PROVIDER` or `GROQ_API_KEY` / `GEMINI_API_KEY` / `OPENAI_API_KEY`, never exposed to client code), picks the gentlest match, and returns its `videoId`, companion line, ambient layer, and volume.
4. Only if the backend or network is unreachable does `pickMusic()` fall back to `tracks.json` / Web Audio calm pads.

## Adding Local Fallback Tracks
1. Place CC0 or royalty-free `.mp3` files (Pixabay, Free Music Archive, Incompetech) inside `Healthcare/public/assets/music/`.
2. Add or update entries in `Healthcare/src/data/tracks.json` with:
   - `id`, `title`, `file` (`/assets/music/<name>.mp3`), `artist`, `license`
   - `mood_tags` (e.g., `["tired", "anxious", "overwhelmed", "low", "restless", "sleep", "focus"]`)
   - `energy` (`1–5`), `intensity` (`1–5`, kept `<= 3` by default), `instruments[]`, `bpm`, `description`
3. If no local `.mp3` file is present for a track yet, `MagicalRadioAudioEngine` automatically plays slow, tempo-free pentatonic Web Audio pads matched to the track's profile so playback never fails.

## Changing the LLM Provider
Configure these environment variables in `backend/.env` (never expose API keys in frontend code):

```env
# Options: groq | gemini | openai (auto-detects from available API keys if unset)
RADIO_LLM_PROVIDER=groq
# Optional custom model override:
# Groq default: openai/gpt-oss-20b
# Gemini default: gemini-2.5-flash
# OpenAI default: gpt-4o-mini
RADIO_LLM_MODEL=openai/gpt-oss-20b

GROQ_API_KEY=...
GEMINI_API_KEY=...
OPENAI_API_KEY=...
```

If `/api/radio` is unreachable, times out (`8s`), or returns invalid output, `pickMusic()` automatically falls back to `pickFallbackTrack()` locally.
