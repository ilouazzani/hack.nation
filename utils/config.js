// Configuration des clés (remplacer les valeurs par vos propres clés)
import Constants from 'expo-constants';

const extra = (Constants?.expoConfig?.extra || Constants?.manifest?.extra) || {};

export const ELEVENLABS_API_KEY = extra.elevenLabsApiKey || '';
export const ELEVENLABS_VOICE_ID = extra.elevenLabsVoiceId || '';
// Par défaut on désactive les requêtes ElevenLabs pour éviter les erreurs en dev/Expo Go
export const ELEVENLABS_STRATEGY = extra.elevenLabsStrategy || 'never'; // never | errors | always
export const ELEVENLABS_MIN_INTERVAL_MS = extra.elevenLabsMinIntervalMs || 15000;
export const ELEVENLABS_DAILY_LIMIT = extra.elevenLabsDailyLimit || 15;

// ExerciseDB (RapidAPI). Renseignez exerciseDbApiKey dans app.json > expo.extra
export const EXERCISEDB_API_KEY = extra.exerciseDbApiKey || '';
export const EXERCISEDB_BASE_URL = extra.exerciseDbBaseUrl || 'https://exercisedb.p.rapidapi.com';

// Optional local proxy to avoid CORS and hide keys during dev
export const PROXY_BASE_URL = extra.proxyBaseUrl || (typeof window !== 'undefined' ? 'http://localhost:8787' : '');
export const USE_PROXY = !!PROXY_BASE_URL;

// Demo mode: force local coaching, skip network AI calls for rock-solid demos
let demoMode = (extra.enableDemoMode === true) || String(extra.enableDemoMode).toLowerCase() === 'true';
export function setDemoMode(v) { demoMode = !!v; }
export function getDemoMode() { return !!demoMode; }
// Back-compat constant (not live-updated); prefer getDemoMode()
export const DEMO_MODE = demoMode;
