# VitalEase

**VitalEase** is an  gamified mental-wellness platform built with **React + Vite** and **Flask + MongoDB**. It combines calm interactive 2D/3D therapeutic worlds, AI-guided reflection rooms, and a patient/admin healthcare portal.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Three.js, Framer Motion, Zustand, Axios, Socket.IO Client |
| **Backend** | Python, Flask 3, Flask-RESTful, Flask-JWT-Extended, Flask-SocketIO, MongoEngine, PyMongo |
| **AI & Voice** | Groq API (`openai/gpt-oss-20b`), `edge-tts` (Narrator, Saint, King, Monk), Parler-TTS (Mira), Faster-Whisper (STT) |
| **Storage & Cache** | MongoDB, Redis (optional — falls back to in-memory cache), Cloudinary |

---

## Project Structure

```text
Health-Care-App/
├── Healthcare/                 # React + Vite frontend (port 5173)
│   ├── public/                 # Static sprites, 3D room assets, & landing images
│   └── src/
│       ├── components/
│       │   ├── Auth/           # Login, Signup, & post-login Check-In form
│       │   ├── Dashboard/      # User dashboard, Mental Health, Games, Leaderboard, Profile
│       │   ├── Admin/          # Admin login & management dashboard
│       │   ├── ReframeGame/    # Reframe Castle 2D/3D world, NPCs, Horse/Bazaar, Magical Radio
│       │   ├── GrowingTree/    # 3D Growing Tree wellness game
│       │   ├── ThoughtBattleGame.jsx / Game/
│       │   ├── EmotionQuest/
│       │   └── LifeQuest/      # Includes animated Meditative Breathing modal
│       ├── services/           # Axios client (`api.js`, `reframeApi.js`, `socket.js`)
│       ├── store/              # Zustand game & quest stores
│       └── App.jsx             # Router & protected route wrappers
│
└── backend/                    # Flask API server (port 5000)
    ├── run.py                  # App entrypoint (Socket.IO + Flask)
    ├── seed.py                 # Seeds initial doctors & medicines
    ├── create_admin.py         # Creates an admin account
    ├── requirements.txt        # Python dependencies
    └── app/
        ├── __init__.py         # Flask app factory, DB/CORS/JWT init, blueprint registration
        ├── models/             # MongoEngine schemas (User, Doctor, Medicine, Appointment, Order, etc.)
        ├── controllers/        # Business logic for auth, profile, doctors, medicines, orders, stats
        ├── routes/             # REST & Socket.IO blueprints (`/api/*`)
        ├── reframe_game/       # Reframe Castle endpoints, Mira (receptionist), & `edge-tts` `/speak`
        ├── agents/             # Standalone NPC AI agents (`affirmation_room`, `king_of_anger`, `temple_monk`)
        └── services/           # Tree task generator, Groq/LLM helpers, & Faster-Whisper transcription
```

---

## Quick Start

### 1. Prerequisites
- **Node.js** 18+ and `npm`
- **Python** 3.10+
- **MongoDB** (local instance or MongoDB Atlas URI)
- **Redis** *(optional — the backend automatically falls back to an in-memory cache if Redis is not running)*

### 2. Backend Setup (`backend/`)

```bash
cd backend
python -m venv venv

# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` (use `backend/.env.example` as a reference):

```env
FLASK_APP=run.py
FLASK_ENV=development
DEBUG=True

JWT_SECRET_KEY=your_jwt_secret_key_here
MONGO_URI=mongodb://localhost:27017/health_care

# Required for AI agents (Reframe Castle mentors, Radio, Growing Tree — uses Groq openai/gpt-oss-20b)
GROQ_API_KEY=your_groq_api_key

# Optional (media uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Install `edge-tts` if not already present in your environment (used for fast Indian English voices without an extra API key):

```bash
pip install edge-tts
```

Seed initial data and start the API server:

```bash
python seed.py
python run.py
```

The backend runs on `http://localhost:5000`.

### 3. Frontend Setup (`Healthcare/`)

```bash
cd Healthcare
npm install
npm run dev
```

Vite runs on `http://localhost:5173` and automatically proxies `/api/*` requests to `http://localhost:5000` (configured in `Healthcare/vite.config.js`).

For a production build:

```bash
# If Node hits heap limits during Vite bundling:
NODE_OPTIONS="--max-old-space-size=4096" npm run build
```

---

## Key Backend API Modules

| Blueprint | Prefix | Purpose |
| :--- | :--- | :--- |
| `auth` | `/api/auth` | User registration & JWT login |
| `profile` | `/api/profile` | Personal info, medical history, & password updates |
| `doctors` / `appointments` | `/api/doctors`, `/api/appointments` | Doctor listings, slots, & booking |
| `medicine` / `cart` / `order` | `/api/medicines`, `/api/cart`, `/api/orders` | Pharmacy catalog, cart, & orders |
| `admin` | `/api/admin` | Admin login & management endpoints |
| `game` / `player_stats` | `/api/game`, `/api/stats` | Scores, achievements, & leaderboard |
| `growing_tree` | `/api/growing-tree` | Daily gentle tasks, watering, & Whisper voice transcription |
| `reframe_game` | `/api/reframe-game` | CBT reframing, Mira receptionist, & `edge-tts` `/speak` synthesis |
| `affirmation_room` | `/api/affirmation-room` | Room 103 Saint — positive affirmations |
| `king_of_anger` | `/api/king-of-anger` | Royal Lounge King of Anger (BETA) — anger-control steps |
| `temple_monk` | `/api/temple-monk` | Temple Monk — calming guidance & temple-etiquette guardrails |
| `radio` | `/api/radio` | AI mood-to-music curator for the Palace Suite Magical Radio |

---

## Voice & AI Architecture Notes

- **LLM Engine**: All AI agents (Mira, Room 103 Saint, King of Anger, Temple Monk, Magical Radio, & Growing Tree) run on **Groq** using the **`openai/gpt-oss-20b`** model (configured via `GROQ_API_KEY`).
- **Text-to-Speech (`/api/reframe-game/speak`)**:
  - **Mira (Lobby Receptionist)**: **Parler-TTS** (with clean browser voice fallback when offline/CPU warming).
  - **Narrator, Saint, King of Anger, & Temple Monk**: **`edge-tts`** with in-memory caching and startup pre-warming for Indian English voices:
    - `narrator`: `en-IN-NeerjaExpressiveNeural`
    - `saint`, `king`, `monk`: `en-IN-PrabhatNeural` (distinct pitch/rate per character)
  - Falls back cleanly to browser `speechSynthesis` if the TTS endpoint is unreachable.
- **Standalone NPC Agents**: Each major AI mentor (`affirmation_room`, `king_of_anger`, `temple_monk`) lives in its own package under `backend/app/agents/` with its own prompt, guardrails, offline fallback responses, and blueprint route so contributors can modify or test each agent independently.
- **Crisis Safety**: User-facing AI agents and the Magical Radio check for crisis/self-harm keywords and route users to real 24/7 helplines (such as **Tele-MANAS: 14416** in India and **988** in the US/Canada).

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Keep frontend and backend changes modular (e.g., place new NPC agents in their own `backend/app/agents/<agent_name>/` package).
3. Verify before opening a PR:
   - Backend: `python -m compileall -q backend/app backend/run.py`
   - Frontend: `npm run build` inside `Healthcare/`
4. Never commit `.env` files, API keys, or database credentials.

---

## License

[Apache License 2.0](LICENSE)
