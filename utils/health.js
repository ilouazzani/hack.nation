// Simple health checks for proxy and APIs
import { PROXY_BASE_URL, USE_PROXY, EXERCISEDB_API_KEY } from './config';

const timeout = (ms) => new Promise((_, r) => setTimeout(() => r(new Error('timeout')), ms));

export async function checkProxyHealth(ms = 2000) {
  if (!USE_PROXY) return { ok: false, note: 'proxy disabled' };
  try {
    const res = await Promise.race([
      fetch(`${PROXY_BASE_URL}/health`),
      timeout(ms),
    ]);
    if (!res || !res.ok) return { ok: false, note: 'HTTP ' + (res?.status || '?') };
    return { ok: true };
  } catch (e) {
    return { ok: false, note: String(e?.message || e) };
  }
}

export async function checkGemini(ms = 2500) {
  if (!USE_PROXY) return { ok: false, note: 'proxy disabled' };
  try {
    const res = await Promise.race([
      fetch(`${PROXY_BASE_URL}/health/gemini`),
      timeout(ms),
    ]);
    if (!res || !res.ok) return { ok: false, note: 'HTTP ' + (res?.status || '?') };
    const j = await res.json();
    return { ok: !!j?.ok, note: j?.note || '' };
  } catch (e) {
    return { ok: false, note: String(e?.message || e) };
  }
}

export async function checkExerciseDB(ms = 2500) {
  if (!USE_PROXY || !EXERCISEDB_API_KEY) return { ok: false, note: 'proxy or key missing' };
  try {
    const res = await Promise.race([
      fetch(`${PROXY_BASE_URL}/api/exercisedb/exercises?limit=1`, { headers: { 'Accept': 'application/json' } }),
      timeout(ms),
    ]);
    if (!res || !res.ok) return { ok: false, note: 'HTTP ' + (res?.status || '?') };
    return { ok: true };
  } catch (e) {
    return { ok: false, note: String(e?.message || e) };
  }
}
