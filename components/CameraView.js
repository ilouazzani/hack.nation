// Caméra + analyse de posture (MVP) avec expo-camera et règles simples
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, AppState } from 'react-native';
import WebCamera from './WebCamera';
import { checkPosture } from '../utils/postureRules';
import { setLastPostureMessage } from '../utils/agent';
import { sendVoiceFeedback } from '../utils/elevenLabs';
import * as Haptics from 'expo-haptics';

export default function CameraView({ exercise, setFeedback }) {
  // Permissions legacy (lazy require) pour compatibilité large
  const [permission, setPermission] = useState({ granted: false, status: null });
  const requestPermission = async () => {
    try {
      let ExpoCamera;
      try { ExpoCamera = require('expo-camera'); } catch {}
      const fn = ExpoCamera?.Camera?.requestCameraPermissionsAsync || ExpoCamera?.requestCameraPermissionsAsync;
      const res = (await fn?.()) || {};
      setPermission({ granted: !!res.granted, status: res.status || null });
    } catch {}
  };
  // Compat: CameraView (SDK 53+) ou Camera (anciens clients). Props: facing vs type.
  const [facing] = useState('front'); // ou 'back'
  const cameraRef = useRef(null);
  const lastWarnRef = useRef(0);
  const [status, setStatus] = useState('idle'); // 'ok' | 'error' | 'success' | 'idle'
  const [statusMsg, setStatusMsg] = useState('');

  // Plus d'auto-demande agressive: laisser l'utilisateur cliquer
  const askPermission = async () => {
    try { await requestPermission?.(); } catch {}
  };

  useEffect(() => {
    let timer;
    let active = true;
    const tick = async () => {
      if (!active) return;
      if (Platform.OS !== 'web' && !permission?.granted) return;
      const fakePose = exercise === 'squat'
        ? { kneeAngle: 85 + Math.round(Math.random() * 40), hipAngle: 70 + Math.round(Math.random() * 50) }
        : { hipAngle: 150 + Math.round(Math.random() * 20) };
      const res = checkPosture(exercise, fakePose);
      const now = Date.now();

      if (res) {
        const lvl = res.level || (res.message?.toLowerCase().includes('bien joué') ? 'success' : 'error');
        setStatus(lvl);
  setStatusMsg(res.message);
  try { setLastPostureMessage(res.message); } catch {}
        if (lvl !== 'success' && now - lastWarnRef.current > 3000) {
          lastWarnRef.current = now;
          try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch {}
          setFeedback(res.message);
          sendVoiceFeedback(res.voiceMessage, res.audioKey, { level: lvl });
        }
      } else {
        setStatus('ok');
        setStatusMsg('Posture OK');
      }
    };
    timer = setInterval(tick, 1000);

    const sub = AppState.addEventListener('change', (state) => {
      active = state === 'active';
    });

    return () => {
      clearInterval(timer);
      sub?.remove?.();
    };
  }, [exercise, setFeedback, permission?.granted]);

  const borderColor = status === 'error' ? '#ef4444' : status === 'success' ? '#10b981' : status === 'ok' ? '#22c55e' : '#999';
  const badgeBg = status === 'error' ? '#ef4444' : status === 'success' ? '#10b981' : status === 'ok' ? '#22c55e' : '#666';

  const [webCamActive, setWebCamActive] = useState(false);
  const renderCameraArea = () => {
    // Web: activer la vraie webcam via getUserMedia
    if (Platform.OS === 'web') {
      return (
        <View style={StyleSheet.absoluteFill}>
          {webCamActive ? (
            <WebCamera active facing={facing === 'back' ? 'environment' : 'user'} onError={() => setWebCamActive(false)} />
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.cameraMock]}>
              <Text style={{ marginBottom: 8 }}>Clique pour démarrer la webcam.</Text>
              <TouchableOpacity style={styles.permBtn} onPress={() => setWebCamActive(true)}>
                <Text style={styles.permBtnText}>Démarrer la caméra</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      );
    }
    if (!permission?.granted) {
      return (
        <View style={[StyleSheet.absoluteFill, styles.cameraMock]}>
          <Text style={{ marginBottom: 8 }}>Autorise l'accès à la caméra pour analyser la posture.</Text>
          <TouchableOpacity style={styles.permBtn} onPress={askPermission}>
            <Text style={styles.permBtnText}>Autoriser la caméra</Text>
          </TouchableOpacity>
        </View>
      );
    }
    // Lazy require pour choisir le composant compatible
    let ExpoCamera;
    try { ExpoCamera = require('expo-camera'); } catch {}
    const CamComp = (typeof ExpoCamera?.Camera === 'function')
      ? ExpoCamera.Camera
      : (typeof ExpoCamera?.CameraView === 'function')
        ? ExpoCamera.CameraView
        : (typeof ExpoCamera?.default === 'function')
          ? ExpoCamera.default
          : null;
    if (!CamComp) {
      return (
        <View style={[StyleSheet.absoluteFill, styles.cameraMock]}>
          <Text>Caméra non supportée par ce client Expo.</Text>
        </View>
      );
    }
    // Choisir la prop selon le composant dispo
    const camProps = (CamComp && ExpoCamera && CamComp === ExpoCamera.CameraView)
      ? { facing }
      : { type: (ExpoCamera?.Constants?.Type?.front ?? facing) };
    return <CamComp style={StyleSheet.absoluteFill} {...camProps} />;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Caméra (analyse posture: {exercise})</Text>
      <View style={styles.cameraBox}>
        {renderCameraArea()}
        {/* Overlay visuel */}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]}>
          <View style={[styles.badge, { backgroundColor: badgeBg, borderColor: '#ffffff22', borderWidth: 1 }]}>
            <Text style={styles.badgeText}>{statusMsg || 'En attente…'}</Text>
          </View>
          <View style={[styles.bracketTL, { borderColor }]} />
          <View style={[styles.bracketTR, { borderColor }]} />
          <View style={[styles.bracketBL, { borderColor }]} />
          <View style={[styles.bracketBR, { borderColor }]} />
        </View>
      </View>
      <Text style={styles.hint}>Astuce: garde le sujet bien centré et à ~2m</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', margin: 10, width: '100%' },
  label: { fontSize: 16, marginBottom: 6, fontWeight: '600', color: '#111' },
  cameraBox: { width: '100%', maxWidth: 680, aspectRatio: 16/9, backgroundColor: '#000', borderRadius: 16, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  cameraMock: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#111', padding: 16 },
  hint: { marginTop: 8, color: '#666' },
  overlay: { borderRadius: 16, justifyContent: 'flex-start', alignItems: 'center' },
  badge: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  badgeText: { color: '#fff', fontWeight: '700' },
  bracketTL: { position: 'absolute', top: 8, left: 8, width: 40, height: 40, borderTopWidth: 3, borderLeftWidth: 3, borderRadius: 8 },
  bracketTR: { position: 'absolute', top: 8, right: 8, width: 40, height: 40, borderTopWidth: 3, borderRightWidth: 3, borderRadius: 8 },
  bracketBL: { position: 'absolute', bottom: 8, left: 8, width: 40, height: 40, borderBottomWidth: 3, borderLeftWidth: 3, borderRadius: 8 },
  bracketBR: { position: 'absolute', bottom: 8, right: 8, width: 40, height: 40, borderBottomWidth: 3, borderRightWidth: 3, borderRadius: 8 },
  permBtn: { backgroundColor: '#007bff', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  permBtnText: { color: '#fff', fontWeight: '700' },
});
