// Règles améliorées: logique par phases + comptage de répétitions (squat),
// messages avec cooldown et encouragements contextuels. Les angles sont simulés.

// Cooldowns per rule to reduce repeated alerts
const lastAlertAt = {
  squat_knee: 0,
  squat_depth: 0,
  squat_phase: 0,
  squat_success: 0,
  push_back: 0,
  generic: 0,
};

// État simple par exercice (global module). Suffisant pour un MVP.
const state = {
  squat: { phase: 'setup', lastHip: null, dir: 0, reps: 0, lastRepTs: 0 },
};

export function checkPosture(exercise, pose) {
  const now = Date.now();

  // Variantes de messages
  const variants = {
    squat: {
      knee: ['Knees too far forward', 'Control knee tracking over toes', 'Push hips back, knees out'],
      depth: ['Go a bit deeper', 'Lower a touch further', 'Add 2–3cm depth while staying tight'],
      down: ['Hips back first', 'Control the descent', 'Brace and sit between your hips'],
      bottom: ['Hold tight at the bottom', 'Heels down, chest proud', 'Stay tight, no bounce'],
      up: ['Drive through mid‑foot', 'Push the floor away', 'Stand tall, chest up'],
      success: ['Nice rep!', 'Clean rep!', 'Great depth and control!'],
    },
    push: {
      back: ['Keep your back straight', 'Brace your core, keep a neutral spine', 'Straighten your line from shoulders to heels'],
    },
  };

  // --- SQUAT: phases + reps (utilise hipAngle et kneeAngle simulés) ---
  if (exercise === 'squat') {
    const hip = Number(pose.hipAngle || 0);
    const knee = Number(pose.kneeAngle || 0);
    const s = state.squat;
    if (s.lastHip == null) s.lastHip = hip;
    const delta = hip - s.lastHip; // >0 monte, <0 descend (avec nos conventions de pose simulée)
    s.dir = Math.abs(delta) > 2 ? (delta > 0 ? +1 : -1) : 0;
    s.lastHip = hip;

    // Seuils heuristiques (adaptés à notre simu)
    const TOP_T = 110;     // proche de station debout
    const BOTTOM_T = 85;   // profondeur suffisante

    // Détection des phases
    if (s.phase === 'setup' || s.phase === 'top') {
      if (s.dir < 0 && hip > BOTTOM_T) {
        s.phase = 'down';
        if (now - lastAlertAt.squat_phase > 1200) {
          lastAlertAt.squat_phase = now;
          const msg = pick(variants.squat.down);
          return { level: 'ok', message: msg, voiceMessage: msg, audioKey: 'attention_posture', phase: s.phase, reps: s.reps };
        }
      }
    }

    if (s.phase === 'down') {
      // Erreurs de genou: trop vers l'avant (kneeAngle trop petit)
      if (knee && knee < 90 && now - lastAlertAt.squat_knee > 3000) {
        lastAlertAt.squat_knee = now;
        const msg = pick(variants.squat.knee);
        return { level: 'error', message: msg, voiceMessage: msg, audioKey: 'attention_posture', phase: s.phase, reps: s.reps };
      }
      // Profondeur insuffisante
      if (hip > 100 && now - lastAlertAt.squat_depth > 3000) {
        lastAlertAt.squat_depth = now;
        const msg = pick(variants.squat.depth);
        return { level: 'error', message: msg, voiceMessage: msg, audioKey: 'descends_un_peu_plus', phase: s.phase, reps: s.reps };
      }
      // Atteinte du fond
      if (hip <= BOTTOM_T) {
        s.phase = 'bottom';
        if (now - lastAlertAt.squat_phase > 1200) {
          lastAlertAt.squat_phase = now;
          const msg = pick(variants.squat.bottom);
          return { level: 'ok', message: msg, voiceMessage: msg, audioKey: 'attention_posture', phase: s.phase, reps: s.reps };
        }
      }
    }

    if (s.phase === 'bottom' && s.dir > 0) {
      s.phase = 'up';
      if (now - lastAlertAt.squat_phase > 1200) {
        lastAlertAt.squat_phase = now;
        const msg = pick(variants.squat.up);
        return { level: 'ok', message: msg, voiceMessage: msg, audioKey: 'attention_posture', phase: s.phase, reps: s.reps };
      }
    }

    if ((s.phase === 'up' || s.phase === 'down') && hip >= TOP_T && s.dir >= 0) {
      // Verrouillage en haut = fin de répétition
      if (s.phase === 'up') {
        s.reps += 1;
        s.lastRepTs = now;
        if (now - lastAlertAt.squat_success > 1800) {
          lastAlertAt.squat_success = now;
          const msg = pick(variants.squat.success);
          s.phase = 'top';
          return { level: 'success', message: msg, voiceMessage: msg, audioKey: 'bien_joue', phase: s.phase, reps: s.reps };
        }
      }
      s.phase = 'top';
    }

    // Encouragement léger si rien d'urgent et rythme lent
    if (now - s.lastRepTs > 6000 && now - lastAlertAt.generic > 7000) {
      lastAlertAt.generic = now;
      return { level: 'ok', message: 'Take a breath, then one clean rep.', voiceMessage: 'Take a breath, then one clean rep.', audioKey: 'attention_posture', phase: s.phase, reps: s.reps };
    }
  }

  // --- PUSH-UP: alignement tronc (plutôt que reps sans bras) ---
  if (exercise === 'push-up') {
    const hip = Number(pose.hipAngle || 0);
    if (hip && hip < 160 && now - lastAlertAt.push_back > 3000) {
      lastAlertAt.push_back = now;
      const msg = pick(variants.push.back);
      return { level: 'error', message: msg, voiceMessage: msg, audioKey: 'attention_posture' };
    }
  }

  // Exercices additionnels (heuristiques simples conservées)
  if (exercise === 'lunge') {
    if (pose.kneeAngle && pose.kneeAngle < 80) {
      return { level: 'error', message: 'Avance un peu plus la fente', voiceMessage: 'Avance légèrement la jambe et stabilise.', audioKey: 'attention_posture' };
    }
  }
  if (exercise === 'deadlift') {
    if (pose.backAngle && pose.backAngle < 170) {
      return { level: 'error', message: 'Dos rond: garde le neutre', voiceMessage: 'Garde le dos neutre et pousse les hanches en arrière.', audioKey: 'attention_posture' };
    }
  }
  if (exercise === 'rowing') {
    if (pose.torsoAngle && pose.torsoAngle < 45) {
      return { level: 'error', message: 'Torso trop vertical', voiceMessage: 'Penche un peu le buste en avant, dos droit.', audioKey: 'attention_posture' };
    }
  }
  if (exercise === 'shoulder_press') {
    if (pose.elbowAngle && pose.elbowAngle < 160) {
      return { level: 'error', message: 'Tends plus les bras en haut', voiceMessage: 'Monte bien au-dessus de la tête et verrouille.', audioKey: 'attention_posture' };
    }
  }
  if (exercise === 'bicep_curl') {
    if (pose.elbowAngle && pose.elbowAngle > 60) {
      return { level: 'error', message: 'Contrôle la descente', voiceMessage: 'Redescends lentement en gardant les coudes fixes.', audioKey: 'attention_posture' };
    }
  }
  if (exercise === 'plank') {
    if (pose.hipAngle && (pose.hipAngle < 160 || pose.hipAngle > 190)) {
      return { level: 'error', message: 'Gaine: aligne épaules-hanches', voiceMessage: 'Aligne épaules, hanches et talons, respire.', audioKey: 'attention_posture' };
    }
  }
  if (exercise === 'burpee' || exercise === 'mountain_climber') {
    if (pose.tempo && pose.tempo < 0.6) {
      return { level: 'ok', message: 'Rythme un peu lent', voiceMessage: 'Accélère légèrement le rythme, garde la forme.', audioKey: 'attention_posture' };
    }
  }

  // Encouragement aléatoire rare
  if (now - lastAlertAt.generic > 7000 && Math.random() < 0.05) {
    lastAlertAt.generic = now;
    return { level: 'success', message: 'Nice work!', voiceMessage: 'Nice work, keep going!', audioKey: 'bien_joue' };
  }
  return null;
}

// Ex: fonction utilitaire d'angle(a,b,c) quand MediaPipe sera intégré
export function angle(a, b, c) {
  // a,b,c: {x,y} - retourne l'angle ABC en degrés
  const ab = { x: a.x - b.x, y: a.y - b.y };
  const cb = { x: c.x - b.x, y: c.y - b.y };
  const dot = ab.x * cb.x + ab.y * cb.y;
  const mag1 = Math.hypot(ab.x, ab.y);
  const mag2 = Math.hypot(cb.x, cb.y);
  const cos = Math.max(-1, Math.min(1, dot / (mag1 * mag2 || 1)));
  return (Math.acos(cos) * 180) / Math.PI;
}
