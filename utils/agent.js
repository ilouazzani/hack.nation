// AI Coach Agent: Gemini-first with local fallback and Demo Mode
import Constants from 'expo-constants';
import { httpFetch } from './http';
import { PROXY_BASE_URL, USE_PROXY, getDemoMode } from './config';
import { speak } from './tts';
import { saveProgram } from './storage';

// Config
const extra = (Constants?.expoConfig?.extra || Constants?.manifest?.extra) || {};
const PROVIDER = extra.aiProvider || 'gemini';
const GEMINI_API_KEY = extra.geminiApiKey || '';
const GEMINI_MODEL = extra.geminiModel || 'gemini-1.5-flash';
const ENABLE_LLM_COOLDOWN = extra.enableLlmCooldown === true || String(extra.enableLlmCooldown).toLowerCase() === 'true';

// Short conversational memory for Gemini
let memory = [];
let lastPostureMessage = '';
export function setLastPostureMessage(msg) { lastPostureMessage = msg || ''; }
let llmCooldownUntil = 0;
export function getLLMCooldownRemaining() { return ENABLE_LLM_COOLDOWN ? Math.max(0, llmCooldownUntil - Date.now()) : 0; }

// Local tools
const tools = {
  adjustProgram: {
    description: 'Ajuste les répétitions du programme en fonction de la consigne',
    run: async ({ program, deltaReps }) => {
      const reps = Math.max(1, (program?.reps ?? 10) + (Number(deltaReps) || 0));
      const next = { ...program, reps };
      await saveProgram(next);
      return { program: next, message: `Réglage effectué: ${reps} reps.` };
    },
  },
};

// Local conversational fallback
const humanState = { focus: null, lastFollowup: '' };
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function pickNew(arr, last) { const x = arr.filter(v => v !== last); return (x.length ? pick(x) : pick(arr)); }
function detectFocus(text) {
  const t = (text || '').toLowerCase();
  if (/chest|pec|pector|bench/.test(t)) return 'chest';
  if (/back|row|pull[- ]?up|lat/.test(t)) return 'back';
  if (/leg|squat|quad|hamstring|glute/.test(t)) return 'legs';
  if (/shoulder|overhead|deltoid/.test(t)) return 'shoulders';
  if (/bicep|curl/.test(t)) return 'biceps';
  if (/tricep|dip/.test(t)) return 'triceps';
  if (/core|abs|plank/.test(t)) return 'core';
  if (/cardio|hiit|run|bike|rower/.test(t)) return 'cardio';
  return null;
}
function smallPlan(focus) {
  const warm = 'warm‑up 3 min (easy cardio + shoulder circles)';
  const plans = {
    chest: 'push‑ups 3×10, dumbbell press 3×8, plank 2×30s',
    back: 'rows 3×10, band pull‑aparts 3×15, dead bug 2×8/side',
    legs: 'squats 3×10, reverse lunges 3×8/side, calf raises 2×12',
    shoulders: 'shoulder press 3×8, lateral raises 3×12, face pulls 2×15',
    biceps: 'curl 3×10, hammer curl 3×8, plank 2×30s',
    triceps: 'dips 3×8, tricep extensions 3×12, push‑up 2×10',
    core: 'plank 3×30s, dead bug 3×6/side, side plank 2×20s/side',
    cardio: 'intervals 6×30s fast/60s easy, plus mobility 5 min',
  };
  const block = plans[focus] || 'squats 3×10, push‑ups 3×10, rows 3×10';
  const title = focus ? `${focus} plan` : 'full‑body plan';
  return `${title}: ${warm}; ${block}.`;
}
function respondRuleBased({ userText, exercise, program, sentiment, persona, actionNote }) {
  const t = (userText || '').toLowerCase();
  const focus = detectFocus(t) || humanState.focus;
  const greeting = /\b(hi|hello|hey|yo|salut|bonjour|how are you|ça va|ca va)\b/i.test(userText || '');
  const askProgram = /(program|plan|today|workout)\b/.test(t);
  const askForm = /(form|technique|posture|shape)\b/.test(t);
  const askReps = /(rep|set|volume|tempo)\b/.test(t);
  const affirm = /(ok|all good|fine|sounds good|go|start)/.test(t);
  const baseCue = lastPostureMessage || (exercise === 'squat' ? 'Drive hips back and keep knees tracking out.' : 'Keep a neutral spine and steady breathing.');
  const followups = [
    'Ready to start, or want me to adjust reps?',
    'Should we focus on form or volume next set?',
    'Any discomfort or tightness I should know about?',
    'Want me to time your sets or count reps?',
  ];
  const fup = pickNew(followups, humanState.lastFollowup); humanState.lastFollowup = fup;
  if (focus && !humanState.focus) humanState.focus = focus;
  let tone = '';
  if (sentiment === 'tired') tone += 'I hear you; we’ll keep quality high and lower load if needed. ';
  if (persona === 'high-energy') tone += 'Let’s keep momentum. ';
  if (persona === 'technical') tone += 'Precision first. ';
  if (greeting && !askProgram && !askForm && !askReps) return `${tone}I’m here and ready to coach. ${baseCue} ${fup}`;
  if (askProgram || focus || /start/.test(t)) return `${tone}${smallPlan(focus)} ${fup}`;
  if (askForm) {
    const cue = lastPostureMessage || (exercise === 'deadlift' ? 'Maintain a neutral spine; let hips hinge back.' : 'Stack ribs over hips, brace, and move smoothly.');
    return `${tone}${cue} ${fup}`;
  }
  if (askReps) return `${tone}Strength: 4×5, Hypertrophy: 3×8‑12, Endurance: 2×15‑20 with short rests. Which track do you want today?`;
  if (affirm) return `${tone}Great. ${baseCue} ${fup}`;
  const adj = actionNote ? ` ${actionNote}` : '';
  return `${tone}${baseCue}${adj} ${fup}`.trim();
}

async function callCloudLLM(prompt) {
  if (getDemoMode() || PROVIDER === 'local') return { text: null };
  if (ENABLE_LLM_COOLDOWN && Date.now() < llmCooldownUntil) return { text: null };
  try {
    if (PROVIDER !== 'gemini') return { text: null };
    const proxyUrl = USE_PROXY
      ? `${PROXY_BASE_URL}/api/gemini/${encodeURIComponent(GEMINI_MODEL)}`
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const sys = 'You are a seasoned, empathetic English fitness coach. Be supportive but firm. Keep replies under 2 short sentences. Include 1 concrete cue when giving form advice. Avoid emojis. If user seems tired/frustrated, acknowledge and suggest one practical adjustment.';
    const historyParts = memory.slice(-4).map(m => ({ role: m.role, parts: [{ text: m.text }] }));
    const body = { systemInstruction: { role: 'system', parts: [{ text: sys }] }, contents: [...historyParts, { role: 'user', parts: [{ text: prompt }] }] };

    let res;
    try { res = await httpFetch(proxyUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); } catch { res = undefined; }
    if (!res || !res.ok) {
      if (res && ENABLE_LLM_COOLDOWN && res.status === 429) {
        const ra = Number(res.headers.get('Retry-After') || 20);
        llmCooldownUntil = Date.now() + Math.max(10, ra) * 1000;
      }
      if (GEMINI_API_KEY) {
        const direct = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
        try { res = await httpFetch(direct, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); } catch (e) { return { text: null, error: String(e?.message || e) }; }
      }
    }

    if (res && res.ok) {
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return { text: text || null };
    }
    const status = res ? res.status : 'network';
    let bodyTxt = '';
    try { if (res) bodyTxt = (await res.text()).slice(0, 200); } catch {}
    console.warn('Gemini error', status, bodyTxt);
    return { text: null, error: `HTTP ${status}` };
  } catch (e) {
    console.warn('LLM error', e);
    return { text: null, error: String(e?.message || e) };
  }
}

export async function runAgent(userText, { exercise, program, profile } = {}) {
  const t = (userText || '').toLowerCase();
  let nextProgram = null;
  let actionNote = '';
  let sentiment = 'neutral';
  if (/fatigu|tired|exhaust|épuis|marre|frustr/.test(t)) sentiment = 'tired';
  if (/bien|great|super|top|facile|easy/.test(t)) sentiment = 'positive';

  if (/fatigu[eé]|trop dur|diminue/.test(t)) {
    const res = await tools.adjustProgram.run({ program, deltaReps: -2 });
    nextProgram = res.program || null;
    actionNote = res.message || '';
    program = nextProgram || program;
  } else if (/trop facile|augmente|plus/.test(t)) {
    const res = await tools.adjustProgram.run({ program, deltaReps: +2 });
    nextProgram = res.program || null;
    actionNote = res.message || '';
    program = nextProgram || program;
  }

  const persona = (profile?.persona) || 'balanced';
  const ctx = `Exercise: ${exercise}\nProgram: ${program?.sets}x${program?.reps}${actionNote ? `\nAction: ${actionNote}` : ''}${lastPostureMessage ? `\nRecent form cue: ${lastPostureMessage}` : ''}\nSentiment: ${sentiment}\nPersona: ${persona}`;
  const prompt = `${ctx}\nUser: ${userText}\nGuidelines: Respond in English, short, empathetic, and actionable. If an adjustment was made, mention it. End with a brief follow-up question to keep the session interactive.`;
  memory.push({ role: 'user', text: userText });
  const llmRes = await callCloudLLM(prompt);
  const llmText = llmRes?.text || null;
  const localMsg = respondRuleBased({ userText, exercise, program, sentiment, persona, actionNote });
  const message = getDemoMode() ? `Demo mode: ${localMsg}` : (llmText || localMsg);
  memory.push({ role: 'model', text: message });
  const tts = { rate: 1.0, pitch: 1.0, language: 'en-US' };
  if (sentiment === 'tired') { tts.rate = 0.95; tts.pitch = 0.95; }
  if (persona === 'high-energy') { tts.rate = 1.05; tts.pitch = 1.05; }
  if (persona === 'technical') { tts.rate = 0.98; tts.pitch = 1.0; }
  await speak(message, tts);
  const used = getDemoMode() ? 'demo-local' : (llmText ? 'gemini' : 'local');
  const meta = { used, error: llmRes?.error };
  return { message, program: nextProgram || undefined, meta };
}
