// Utilitaire pour envoyer un retour vocal via ElevenLabs avec fallback Expo Speech
import { speak } from './tts';
import { playFallback } from './audioFallback';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, ELEVENLABS_STRATEGY, ELEVENLABS_MIN_INTERVAL_MS, ELEVENLABS_DAILY_LIMIT } from './config';

let lastCall = 0;
const QUOTA_KEY = 'elabs.quota.v1';

export async function getElevenLabsUsage() {
  try {
    const today = new Date();
    const key = `${today.getFullYear()}-${today.getMonth()+1}-${today.getDate()}`;
    const raw = await AsyncStorage.getItem(QUOTA_KEY);
    const data = raw ? JSON.parse(raw) : {};
    const used = Number(data[key] || 0);
    const limit = Number(ELEVENLABS_DAILY_LIMIT || 0);
    return { dateKey: key, used, limit, remaining: Math.max(0, limit - used) };
  } catch {
    return { dateKey: '', used: 0, limit: Number(ELEVENLABS_DAILY_LIMIT || 0), remaining: Number(ELEVENLABS_DAILY_LIMIT || 0) };
  }
}

async function checkAndBumpDailyQuota() {
  try {
    const today = new Date();
    const key = `${today.getFullYear()}-${today.getMonth()+1}-${today.getDate()}`;
    const raw = await AsyncStorage.getItem(QUOTA_KEY);
    const data = raw ? JSON.parse(raw) : {};
    const current = data[key] || 0;
    if (current >= ELEVENLABS_DAILY_LIMIT) return false;
    data[key] = current + 1;
    await AsyncStorage.setItem(QUOTA_KEY, JSON.stringify(data));
    return true;
  } catch {
    return true; // en cas d'erreur, ne bloque pas
  }
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

async function playFromCacheOrSave(text, uriOrBuffer) {
  try {
    const id = hash(text);
    const cacheDir = FileSystem.cacheDirectory + 'elabs/';
    await FileSystem.makeDirectoryAsync(cacheDir, { intermediates: true });
    const filePath = cacheDir + id + '.mp3';
    const exists = await FileSystem.getInfoAsync(filePath);
    if (!exists.exists) {
      if (typeof uriOrBuffer === 'string' && uriOrBuffer.startsWith('file://')) {
        await FileSystem.copyAsync({ from: uriOrBuffer, to: filePath });
      } else if (typeof uriOrBuffer === 'string' && uriOrBuffer.startsWith('data:')) {
        await FileSystem.writeAsStringAsync(filePath, uriOrBuffer.split(',')[1], { encoding: FileSystem.EncodingType.Base64 });
      } else {
        // Unknown source: skip write
      }
    }
    // Play cached with expo-av
    const { Audio } = require('expo-av');
    const sound = new Audio.Sound();
    await sound.loadAsync({ uri: filePath });
    await sound.playAsync();
  } catch {}
}

// Strategy: only critical errors go to ElevenLabs; confirmations stay local
export async function sendVoiceFeedback(text, audioKey, { level } = {}) {
  const safeText = typeof text === 'string' ? text : String(text ?? '');
  if (!safeText && !audioKey) return;

  // 1) Toujours: jouer une phrase locale si dispo
  if (audioKey) {
    try { await playFallback(audioKey); } catch {}
  }

  // 2) Toujours: TTS local pour un retour immédiat (confirmations, neutre)
  if (safeText) await speak(safeText);

  // 3) Optionnel: ElevenLabs (prioriser erreurs critiques seulement)
  const critical = level && level !== 'success' && level !== 'ok';
  if (!critical) return;
  if (!ELEVENLABS_API_KEY || ELEVENLABS_STRATEGY === 'never' || !safeText) return;

  const now = Date.now();
  const tooSoon = now - lastCall < ELEVENLABS_MIN_INTERVAL_MS;
  const shouldCall = (() => {
    if (ELEVENLABS_STRATEGY === 'always') return !tooSoon;
    const isError = level !== 'success';
    return isError && !tooSoon;
  })();

  if (!shouldCall) return;
  const quotaOk = await checkAndBumpDailyQuota();
  if (!quotaOk) return;
  lastCall = now;

  // TODO: Appel réseau réel ElevenLabs -> récupérer un MP3 et le mettre en cache avec playFromCacheOrSave(safeText, dataUri)
  // Pour dev Expo Go, on garde ce bloc désactivé par défaut.
}
