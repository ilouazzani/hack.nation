// Curated YouTube video IDs for common exercises to ensure reliable embeds
const MAP = {
  'squat': 'U3QdABg2Ygk',
  'deadlift': 'op9kVnSso6Q',
  'push-up': 'IODxDxX7oi4',
  'lunge': 'QOVaHwm-Q6U',
  'plank': 'ASdvN_XEl_c',
  'shoulder_press': 'qEwKCR5JCog',
  'rowing': 'GZbfZ033f74', // bent-over row
  'bicep_curl': 'ykJmrZ5v0Oo',
  'burpee': 'JZQA08SlJnM',
  'mountain_climber': 'cnyTQDSE884',
};

export function getYouTubeIdForExercise(exKey, name) {
  const key = String(exKey || '').toLowerCase();
  if (MAP[key]) return MAP[key];
  const n = String(name || '').toLowerCase();
  if (n.includes('squat')) return MAP['squat'];
  if (n.includes('deadlift') || n.includes('soulev')) return MAP['deadlift'];
  if (n.includes('push')) return MAP['push-up'];
  if (n.includes('lunge') || n.includes('fente')) return MAP['lunge'];
  if (n.includes('plank') || n.includes('gainage')) return MAP['plank'];
  if (n.includes('shoulder') || n.includes('epaules') || n.includes('épaules')) return MAP['shoulder_press'];
  if (n.includes('row')) return MAP['rowing'];
  if (n.includes('curl')) return MAP['bicep_curl'];
  if (n.includes('burpee')) return MAP['burpee'];
  if (n.includes('mountain')) return MAP['mountain_climber'];
  return null;
}

// Optional: search YouTube via proxy when curated map misses
import Constants from 'expo-constants';
import { PROXY_BASE_URL, USE_PROXY } from './config';
import { httpFetch } from './http';

export async function searchYouTubeIdFallback(query) {
  try {
    if (!USE_PROXY) return null;
    const q = (query || '').trim();
    if (!q) return null;
    const url = `${PROXY_BASE_URL}/api/youtube/search?q=${encodeURIComponent(q + ' exercise tutorial')}&maxResults=3`;
    const res = await httpFetch(url, { method: 'GET' });
    if (!res || !res.ok) return null;
    const json = await res.json();
    const items = Array.isArray(json?.items) ? json.items : [];
    const vid = items.find(it => it?.id?.videoId)?.id?.videoId || null;
    return vid || null;
  } catch {
    return null;
  }
}
