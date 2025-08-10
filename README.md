# Coach Sportif MVP

MVP React Native (Expo) pour coaching sportif avec détection de posture, voix et retours audio.

## Installation

1. Installer les dépendances

```
npm install
npx expo install expo-camera expo-av expo-speech expo-file-system @react-native-async-storage/async-storage
npm i @react-native-voice/voice
```

2. Clés ElevenLabs

- Ouvrir `app.json` et renseigner `expo.extra.elevenLabsApiKey` et `expo.extra.elevenLabsVoiceId` (optionnel).

3. MP3 de secours

- Placer les fichiers dans `assets/preRecordedPhrases/`:
  - `descends_un_peu_plus.mp3`
  - `bien_joue.mp3`
  - `attention_posture.mp3`

## Démarrage

```
npm run start
```

Scanne le QR code dans Expo Go (iOS/Android) ou utilise `npm run android`/`npm run ios`.

# CoachSport (MVP)

Cross‑platform AI sports coach (Expo) with camera posture cues, Gemini coach chat, and ExerciseDB details.

## Features
- Web + mobile (Expo): camera overlay, voice control, AI chat
- Gemini (Google Generative Language) for coaching replies
- ExerciseDB integration for exercise data and GIFs
- Local proxy for dev (no CORS, no client key exposure)
- Voice polish: web STT (Web Speech API), TTS barge‑in, cooldowns

## Dev Setup
1. Put keys in `app.json` → `expo.extra`:
  - `geminiApiKey`
  - `exerciseDbApiKey`, `exerciseDbBaseUrl`
  - `elevenLabsApiKey`, `elevenLabsVoiceId` (optional)
  - `proxyBaseUrl`: `http://localhost:8787`
2. Start proxy & web:
  - Terminal A: `npm run proxy`
  - Terminal B: `npx expo start --web --port 8088 --clear`

## Troubleshooting
- Proxy 500: check keys in app.json extras
- Browser errors: ensure proxy is running and `proxyBaseUrl` is set
- ElevenLabs costs: `elevenLabsStrategy` can be `never`/`errors`/`always` in extras

## Next Up
- MediaPipe Pose on web for true angles
- Real ElevenLabs TTS/STT via proxy websocket
- Encrypted storage and pre‑recorded critical phrases
