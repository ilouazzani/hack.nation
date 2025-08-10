// Reconnaissance vocale: essaie @react-native-voice/voice, sinon fallback simulation
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const isExpoGo = !Constants?.appOwnership || Constants?.appOwnership === 'expo';

let Voice = null;
try {
  if (!isExpoGo) {
    // Évite d'initialiser la lib native sous Expo Go (peut causer des erreurs)
    Voice = require('@react-native-voice/voice').default || require('@react-native-voice/voice');
  }
} catch (e1) {
  try {
    Voice = require('react-native-voice').default || require('react-native-voice');
  } catch (e2) {
    Voice = null;
  }
}

export async function recognizeVoice({ locale = 'fr-FR', timeoutMs = 1800 } = {}) {
  // Web: try Web Speech API if available
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      return new Promise((resolve) => {
        const rec = new SR();
        rec.lang = locale || 'en-US';
        rec.interimResults = false;
        let done = false;
        const finish = (text = '') => { if (!done) { done = true; try { rec.stop(); } catch {} resolve(text); } };
        rec.onresult = (e) => {
          try {
            const val = e.results?.[0]?.[0]?.transcript || '';
            finish(val);
          } catch { finish(''); }
        };
        rec.onerror = () => finish('');
        rec.onend = () => finish('');
        try { rec.start(); } catch { finish(''); }
        setTimeout(() => finish(''), timeoutMs || 3000);
      });
    }
  }

  // Sous Expo Go, on retourne un texte simulé pour éviter les crashs micro
  if (isExpoGo || !Voice) {
    return new Promise((resolve) => setTimeout(() => resolve('I am tired'), 800));
  }

  return new Promise(async (resolve) => {
    let resolved = false;
    const cleanup = () => {
      try {
        Voice?.destroy?.();
        Voice?.removeAllListeners?.();
      } catch {}
    };

    const done = (text) => {
      if (resolved) return;
      resolved = true;
      cleanup();
      resolve(text || '');
    };

    try {
      Voice.onSpeechResults = (e) => {
        const values = e?.value || [];
        if (values.length) done(values[0]);
      };
      Voice.onSpeechError = () => done('');
      await Voice.start(locale);
    } catch (e) {
      return done('');
    }

    setTimeout(async () => {
      try { await Voice.stop?.(); } catch {}
      done('');
    }, timeoutMs);
  });
}

export function normalizeText(t) {
  try {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  } catch {
    return String(t || '').toLowerCase();
  }
}
