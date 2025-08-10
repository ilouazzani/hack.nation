// WebCamera: simple HTML5 webcam for web builds
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function WebCamera({ facing = 'user', active = true, onReady, onError }) {
  const videoRef = useRef(null);
  const [err, setErr] = useState('');
  const streamRef = useRef(null);

  useEffect(() => {
    const start = async () => {
      try {
        if (!navigator?.mediaDevices?.getUserMedia) {
          throw new Error('MediaDevices.getUserMedia non supporté');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing === 'back' ? { exact: 'environment' } : 'user' },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        onReady?.();
      } catch (e) {
        const m = e?.message || 'Erreur caméra web';
        setErr(m);
        onError?.(m);
      }
    };
    if (active) start();
    return () => {
      try { streamRef.current?.getTracks?.().forEach((t) => t.stop()); } catch {}
      streamRef.current = null;
    };
  }, [facing, active, onReady, onError]);

  return (
    <View style={styles.root}>
      {/* Native video tag works under React Native Web */}
      <video ref={videoRef} style={styles.video} playsInline muted />
      {!!err && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>Caméra web: {err}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'relative', width: '100%', height: '100%', backgroundColor: '#000' },
  video: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', objectFit: 'cover' },
  banner: { position: 'absolute', left: 8, bottom: 8, backgroundColor: '#00000088', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  bannerText: { color: '#fff', fontSize: 12 },
});
