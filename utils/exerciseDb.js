// Thin client for ExerciseDB (RapidAPI)
import { EXERCISEDB_API_KEY, EXERCISEDB_BASE_URL, PROXY_BASE_URL, USE_PROXY } from './config';
import { httpFetch } from './http';

const headers = () => {
  const h = { 'Accept': 'application/json' };
  if (EXERCISEDB_API_KEY) h['X-RapidAPI-Key'] = EXERCISEDB_API_KEY;
  if (EXERCISEDB_BASE_URL.includes('rapidapi')) h['X-RapidAPI-Host'] = 'exercisedb.p.rapidapi.com';
  return h;
};

async function jsonFetch(path) {
  try {
    const base = USE_PROXY ? `${PROXY_BASE_URL}/api/exercisedb` : EXERCISEDB_BASE_URL;
    const url = `${base}${path}`;
  const res = await httpFetch(url, { headers: headers() });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn('ExerciseDB fetch error', e?.message || e);
    return null;
  }
}

export async function searchExercisesByName(q, limit = 12) {
  if (!EXERCISEDB_API_KEY) return [];
  // Try direct; if empty, try simple aliases
  const data = await jsonFetch(`/exercises/name/${encodeURIComponent(q)}`);
  if (!Array.isArray(data)) return [];
  let out = data;
  if (out.length === 0) {
    const alias = aliasName(q);
    if (alias && alias !== q) {
      const alt = await jsonFetch(`/exercises/name/${encodeURIComponent(alias)}`);
      if (Array.isArray(alt)) out = alt;
    }
  }
  return out.slice(0, limit);
}

export async function getExerciseById(id) {
  if (!EXERCISEDB_API_KEY) return null;
  const data = await jsonFetch(`/exercises/exercise/${encodeURIComponent(id)}`);
  return data || null;
}

export async function listByTarget(target, limit = 20) {
  if (!EXERCISEDB_API_KEY) return [];
  const data = await jsonFetch(`/exercises/target/${encodeURIComponent(target)}`);
  if (!Array.isArray(data)) return [];
  return data.slice(0, limit);
}

export function guessYoutubeSearch(exerciseName) {
  const q = encodeURIComponent(`${exerciseName} exercise tutorial`);
  return `https://www.youtube.com/results?search_query=${q}`;
}

function aliasName(q) {
  const s = String(q || '').toLowerCase();
  const map = new Map([
    ['pompes', 'push up'],
    ['push-up', 'push up'],
    ['push ups', 'push up'],
    ['fente', 'lunge'],
    ['developpe epaules', 'shoulder press'],
    ['developpe épaules', 'shoulder press'],
    ['souleve de terre', 'deadlift'],
    ['soulevé de terre', 'deadlift'],
    ['rowing', 'row'],
  ]);
  for (const [k, v] of map.entries()) {
    if (s.includes(k)) return v;
  }
  return s;
}
