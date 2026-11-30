# BolCivic — Speak. Report. Track.

A voice-first civic complaint prototype for India. Built as a no-key, Docker-startable web app.

## Run locally
```bash
docker compose up --build
```
Open http://localhost:3000

Or run without Docker:
```bash
npm start
```

## Demo flow
1. Choose Hindi or English.
2. Tap the microphone and describe a civic issue (or type in the transcript box).
3. Add a landmark or use browser location.
4. Confirm to create a local demo reference ID.
5. Enter or speak that ID in the status checker.

## Voice support
Uses the browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) and `speechSynthesis`. Speech recognition support varies by browser and device. Chrome/Edge generally offer the best demo experience. Microphone access requires localhost or HTTPS. Typing fallback is always available.

## Important prototype boundary
This is a front-end demo. Records are stored in browser localStorage. It does not submit to a municipal authority, verify a location, or retrieve live civic status. Do not use it for emergency reporting.

## Project structure
- `server.js`: dependency-free static server
- `public/index.html`: main screen
- `public/styles.css`: responsive UI
- `public/app.js`: voice, local records, status lookup
- `Dockerfile`, `docker-compose.yml`: container startup

## Before submission
- Push this folder to a **public GitHub repository**.
- Test `docker compose up --build` from a fresh clone.
- Record a <=3-minute demo showing the full flow.
- Replace demo-only claims with real integration only if you have a verified municipal partner/API.
