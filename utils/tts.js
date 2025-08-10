// TTS util: utilise Expo Speech si dispo, sinon no-op
let Speech = null;
try {
  Speech = require('expo-speech');
} catch (e) {
  // expo-speech non installé, fallback silencieux
}

export async function speak(text, options = {}) {
  const msg = typeof text === 'string' ? text : String(text ?? '');
  if (!msg) return;
  if (Speech && typeof Speech.speak === 'function') {
    try {
      // Par défaut on parle en anglais (chat du coach en EN)
      Speech.speak(msg, { language: 'en-US', pitch: 1.0, rate: 1.0, ...options });
    } catch (e) {
      console.warn('Speech.speak error:', e);
    }
  } else {
    console.log('[TTS]', msg);
  }
}

export function stopSpeech() {
  try {
    if (Speech && typeof Speech.stop === 'function') {
      Speech.stop();
    }
  } catch {}
}
