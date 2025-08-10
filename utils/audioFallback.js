// Lecture de phrases pré-enregistrées (fallback)
// Supporte à la fois des fichiers statiques (require) et des enregistrements runtime (URI)
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DYN_KEY = 'audio.registry.v1';
let dynamic = null; // { fr: { key: uri } }

export const registry = {
  fr: {
    descends_un_peu_plus: require('../assets/preRecordedPhrases/descends_un_peu_plus.mp3'),
    bien_joue: require('../assets/preRecordedPhrases/bien_joue.mp3'),
    attention_posture: require('../assets/preRecordedPhrases/attention_posture.mp3'),
  },
};

async function ensureLoaded() {
  if (dynamic) return dynamic;
  try {
    const v = await AsyncStorage.getItem(DYN_KEY);
    dynamic = v ? JSON.parse(v) : { fr: {} };
  } catch {
    dynamic = { fr: {} };
  }
  return dynamic;
}

export async function registerFallback(key, uri, locale = 'fr') {
  await ensureLoaded();
  try {
    dynamic[locale] = dynamic[locale] || {};
    dynamic[locale][key] = uri;
    await AsyncStorage.setItem(DYN_KEY, JSON.stringify(dynamic));
  } catch {}
}

export async function playFallback(key, locale = 'fr') {
  try {
    await ensureLoaded();
    const uri = dynamic?.[locale]?.[key];
    const sound = new Audio.Sound();
    if (uri) {
      await sound.loadAsync({ uri });
      await sound.playAsync();
      return;
    }
    const mod = registry[locale]?.[key];
    if (!mod) return; // rien à jouer
    await sound.loadAsync(mod);
    await sound.playAsync();
  } catch (e) {
    // On web, audio types might not be supported; keep it quiet for demos
    if (typeof window !== 'undefined') {
      console.debug('Fallback audio skipped:', e?.message || e);
    } else {
      console.log('Fallback audio error:', e);
    }
  }
}
