// Minimal proxy for Gemini, ExerciseDB, and ElevenLabs with CORS enabled
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
let fetchFn = (typeof fetch !== 'undefined') ? fetch : null;
if (!fetchFn) {
  try { fetchFn = require('node-fetch'); } catch {}
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use((req, _res, next) => {
  const start = Date.now();
  const { method, url } = req;
  console.log(`[REQ] ${method} ${url}`);
  const done = () => console.log(`[RES] ${method} ${url} ${Date.now()-start}ms`);
  _res.on('finish', done);
  _res.on('close', done);
  next();
});

const PORT = process.env.PORT || 8787;

// Load extras from app.json if present
function loadExtras() {
  try {
    const p = path.join(__dirname, '..', 'app.json');
    const raw = fs.readFileSync(p, 'utf8');
    const j = JSON.parse(raw);
    return (j && j.expo && j.expo.extra) || {};
  } catch {
    return {};
  }
}
const extras = loadExtras();
function getCfg(name, envName) {
  return process.env[envName] || extras[name] || '';
}

// Simple global rate limiter for Gemini requests (token bucket style)
// Default: disabled (RPM=0) unless explicitly set
const GEMINI_RPM = Number(process.env.GEMINI_RPM || extras.geminiRpm || 0); // 0 => unlimited
const DISABLE_LIMITER = String(process.env.DISABLE_GEMINI_LIMITER || extras.disableGeminiLimiter || 'true').toLowerCase() === 'true' || GEMINI_RPM <= 0;
let geminiTokens = GEMINI_RPM;
let lastRefill = Date.now();
function takeGeminiToken() {
  if (DISABLE_LIMITER) return true;
  const now = Date.now();
  const elapsed = now - lastRefill;
  const refill = Math.floor(elapsed / 60000) * GEMINI_RPM; // per minute
  if (refill > 0) {
    geminiTokens = Math.min(GEMINI_RPM, geminiTokens + refill);
    lastRefill = now;
  }
  if (geminiTokens > 0) {
    geminiTokens -= 1;
    return true;
  }
  return false;
}

app.post('/api/gemini/:model', async (req, res) => {
  try {
  const key = getCfg('geminiApiKey', 'GEMINI_API_KEY');
    const model = encodeURIComponent(req.params.model);
    if (!key) return res.status(500).json({ error: 'No GEMINI_API_KEY set' });
    if (!takeGeminiToken()) {
      const retryAfter = 10; // seconds
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'rate_limited', note: `Server limit ~${GEMINI_RPM}/min reached. Try again shortly.` });
    }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
  const r = await fetchFn(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req.body || {}) });
    const j = await r.text();
    res.status(r.status).type(r.headers.get('content-type') || 'application/json').send(j);
  } catch (e) { res.status(500).json({ error: 'gemini_proxy_error', detail: String(e.message || e) }); }
});

// Cached health check for Gemini (avoids burning quota)
let lastGeminiHealth = { ok: false, ts: 0, note: 'not checked' };
const HEALTH_TTL_MS = 45000;
app.get('/health/gemini', async (_req, res) => {
  try {
    const now = Date.now();
    if (now - lastGeminiHealth.ts < HEALTH_TTL_MS) {
      return res.json({ ...lastGeminiHealth, cached: true });
    }
    const key = getCfg('geminiApiKey', 'GEMINI_API_KEY');
    if (!key) {
      lastGeminiHealth = { ok: false, ts: now, note: 'no key' };
      return res.status(200).json(lastGeminiHealth);
    }
    // Light-weight models list check
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
    const r = await fetchFn(url);
    lastGeminiHealth = { ok: !!r && r.ok, ts: now, note: r ? `HTTP ${r.status}` : 'no response' };
    return res.status(200).json(lastGeminiHealth);
  } catch (e) {
    lastGeminiHealth = { ok: false, ts: Date.now(), note: String(e.message || e) };
    return res.status(200).json(lastGeminiHealth);
  }
});

app.use('/api/exercisedb', async (req, res) => {
  try {
    const key = getCfg('exerciseDbApiKey', 'EXERCISEDB_API_KEY');
    const base = getCfg('exerciseDbBaseUrl', 'EXERCISEDB_BASE_URL') || 'https://exercisedb.p.rapidapi.com';
    if (!key) return res.status(500).json({ error: 'No EXERCISEDB_API_KEY set' });
    const suffix = (req.originalUrl || '').replace(/^\/api\/exercisedb\/?/, '');
    const url = `${base}/${suffix}`.replace(/\/+$/, '');
    const r = await fetchFn(url, { headers: { 'X-RapidAPI-Key': key, 'X-RapidAPI-Host': 'exercisedb.p.rapidapi.com', 'Accept': 'application/json' } });
    const body = await r.text();
    res.status(r.status).type(r.headers.get('content-type') || 'application/json').send(body);
  } catch (e) { res.status(500).json({ error: 'exercisedb_proxy_error', detail: String(e.message || e) }); }
});

app.post('/api/elevenlabs/tts/:voiceId', async (req, res) => {
  try {
  const key = getCfg('elevenLabsApiKey', 'ELEVENLABS_API_KEY');
    const voiceId = encodeURIComponent(req.params.voiceId);
    if (!key) return res.status(500).json({ error: 'No ELEVENLABS_API_KEY set' });
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
  const r = await fetchFn(url, { method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(req.body || {}) });
    const buf = await r.arrayBuffer();
    res.status(r.status).set('Content-Type', r.headers.get('content-type') || 'audio/mpeg').send(Buffer.from(buf));
  } catch (e) { res.status(500).json({ error: 'elevenlabs_proxy_error', detail: String(e.message || e) }); }
});

app.get('/health', (req, res) => res.json({ ok: true }));

// YouTube Data API v3 proxy (search + details)
app.get('/api/youtube/search', async (req, res) => {
  try {
    const key = getCfg('youtubeApiKey', 'YOUTUBE_API_KEY');
    if (!key) return res.status(500).json({ error: 'No YOUTUBE_API_KEY set' });
    const q = (req.query.q || '').toString();
    if (!q) return res.status(400).json({ error: 'Missing query param q' });
    const maxResults = Math.min(10, Math.max(1, Number(req.query.maxResults || 3)));
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('key', key);
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('type', 'video');
    url.searchParams.set('maxResults', String(maxResults));
    url.searchParams.set('q', q);
    url.searchParams.set('safeSearch', 'moderate');
    const r = await fetchFn(url.toString());
    const body = await r.text();
    res.status(r.status).type(r.headers.get('content-type') || 'application/json').send(body);
  } catch (e) { res.status(500).json({ error: 'youtube_search_error', detail: String(e.message || e) }); }
});

app.get('/api/youtube/videos', async (req, res) => {
  try {
    const key = getCfg('youtubeApiKey', 'YOUTUBE_API_KEY');
    if (!key) return res.status(500).json({ error: 'No YOUTUBE_API_KEY set' });
    const ids = (req.query.ids || '').toString();
    if (!ids) return res.status(400).json({ error: 'Missing query param ids' });
    const url = new URL('https://www.googleapis.com/youtube/v3/videos');
    url.searchParams.set('key', key);
    url.searchParams.set('part', 'snippet,contentDetails');
    url.searchParams.set('id', ids);
    const r = await fetchFn(url.toString());
    const body = await r.text();
    res.status(r.status).type(r.headers.get('content-type') || 'application/json').send(body);
  } catch (e) { res.status(500).json({ error: 'youtube_videos_error', detail: String(e.message || e) }); }
});

app.listen(PORT, () => console.log('Proxy listening on http://localhost:' + PORT));
console.log(`[Limiter] Gemini limiter: ${DISABLE_LIMITER ? 'DISABLED' : `ENABLED ~${GEMINI_RPM}/min`}`);
