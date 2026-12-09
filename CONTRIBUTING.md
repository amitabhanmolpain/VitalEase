# Contributing to VitalEase (Reframe Castle)

Thank you for wanting to help! 🌿 **VitalEase** is a calm, pixel-art mental wellness platform and interactive game world (**Reframe Castle**) that supports people who feel stressed, burnt out, or anxious. Every thoughtful contribution helps make it a kinder place.

New and unique ideas are heavily appreciated! Just be sure to respect the core design, safety rules, and guidelines below.

By taking part, you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

---

## Ways to Contribute
- Report bugs
- Suggest unique features, new calming mechanics, or new rooms and characters
- Fix issues (look for the `good first issue` label)
- Add royalty-free music, pixel art, or voice/sound improvements (see asset rules below)
- Improve dialogue and character writing inside `backend/app/agents/`

---

## Getting Started

1. **Fork** the repository and **clone** your fork:
   ```bash
   git clone https://github.com/YOUR-USERNAME/Health-Care-App.git
   cd Health-Care-App
   ```
2. **Backend setup (`backend/`):**
   ```bash
   cd backend
   python -m venv venv
   # Windows: .\venv\Scripts\Activate.ps1 | macOS/Linux: source venv/bin/activate
   pip install -r requirements.txt
   ```
   Copy `backend/.env.example` to `backend/.env` and add your own keys. **Never commit your `.env` file.**
   ```bash
   python seed.py
   python run.py
   ```
3. **Frontend setup (`Healthcare/`):**
   ```bash
   cd Healthcare
   npm install
   npm run dev
   ```

---

## Making Changes

1. Create a branch from `main`:
   ```bash
   git checkout -b feature/short-description
   ```
2. Make small, focused changes.
3. Write clear commit messages, for example:
   `Add breathing exercise cue to Monk dialogue`
4. Test both backend (`python -m compileall -q app run.py`) and frontend (`npm run build` / `npm run lint`) locally.
5. Push your branch and open a **Pull Request** explaining what you changed and why.
   - **Mandatory:** Every Pull Request **must attach a screen-recording video with audio** showing your changes working end-to-end.

---

## Pull Request Checklist
- [ ] **Video with audio attached** demonstrating the change working live
- [ ] The project runs and builds without errors (`npm run build` & `compileall`)
- [ ] **No `README.md` changes** and not a spam/low-effort PR
- [ ] Overall **code design and game design** are preserved
- [ ] Any new 3D models / game sprites were created using **Nano Banana**
- [ ] No API keys, passwords, malware, or personal data in the code
- [ ] New assets have a valid royalty-free or original license documented
- [ ] Linked the related issue (for example, `Fixes #12`)

---

## Code Style
- Frontend uses **ESLint** (`npm run lint` in `Healthcare/`).
- Use clear, descriptive names and concise comments only where the *why* isn't obvious.
- Keep functions small and place new standalone AI agents in their own folder under `backend/app/agents/<agent_name>/`.

---

## Reporting Bugs
Open an issue and include:
- What you expected vs. what happened
- Exact steps to reproduce
- Browser / OS and a screenshot or video if possible

## Suggesting Features
Open an issue titled `Feature: ...` and explain your unique idea and how it supports users' calm and mental wellness.

---

## Project-Specific Rules

### 1. Respect Mental Health & Safety First
This platform supports vulnerable people—you **must respect mental health** in every line of code and dialogue:
- Changes to crisis detection, helplines (`14416` Tele-MANAS / `988`), or disclaimers require maintainer review.
- NPC dialogue must never diagnose, give medical advice, or use shaming/harmful language.
- Never add real user conversations or personal data, even as test data.

### 2. Strict PR & Design Rules
- **No README edits or spam PRs:** Pull requests that only modify `README.md` or submit spam/trivial typo edits are not allowed and will be closed.
- **Video + Audio Proof Required:** Every PR must include an attached video recording with audio so maintainers can verify gameplay, UI, and voice/sound behavior.
- **Preserve Overall Code & Game Design:** Unique ideas are heavily appreciated, **but changing the overall code architecture or core game design without maintainer approval is not appreciated.** Build within the existing VitalEase / Reframe Castle structure.
- **3D Models via Nano Banana:** Any 3D models or 3D character/environment sprites created for the game should be made using **Nano Banana** so the visual art style remains consistent.

### 3. Zero Tolerance for Malware
- **Do not input any sort of malware, obfuscated scripts, backdoors, or malicious dependencies** into the codebase.
- If any malicious code is found in a PR or commit, it will be **immediately reported** and the contributor will be permanently banned.

### 4. Assets and Licenses
- Only add music, art, and voices that are royalty-free or created by you.
- Document the source and license in `ASSETS.md` if adding external media.
- Do not add copyrighted film scores, commercial songs, or copyrighted characters.

---

## Need Help?
Open a GitHub Issue or ask in GitHub Discussions. Thoughtful questions from beginners are always welcome!

Thank you for helping make a calmer corner of the internet. 🌿
