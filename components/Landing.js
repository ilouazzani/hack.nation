import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export default function Landing({ onStart, onOpenAI }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, [pulse, float]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient
        colors={["#0f172a", "#0b1222", "#0a0f1b"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.bg}
      />

      {/* Glow orbs */}
      <Animated.View style={[styles.orb, styles.orb1, { transform: [{ scale }] }]} />
      <Animated.View style={[styles.orb, styles.orb2, { transform: [{ translateY }] }]} />

      <View style={styles.center}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <Text style={styles.logo}>CoachSport</Text>
        </Animated.View>
        <Text style={styles.tagline}>Analyse posture + Coaching IA, en temps réel</Text>
        <View style={styles.ctaRow}>
          <TouchableOpacity onPress={onStart} style={[styles.btn, styles.btnPrimary]}> 
            <Text style={styles.btnPrimaryText}>Commencer</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onOpenAI} style={[styles.btn, styles.btnGhost]}> 
            <Text style={styles.btnGhostText}>🤖 Coach IA</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.note}>{Platform.OS === 'web' ? 'Webcam supportée sur navigateur' : 'Caméra et voix activables'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  logo: { fontSize: 44, fontWeight: '900', letterSpacing: 1.2, color: '#e5e7eb', textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 16 },
  tagline: { marginTop: 10, color: '#cbd5e1', fontWeight: '600' },
  ctaRow: { flexDirection: 'row', marginTop: 22, gap: 12 },
  btn: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 14 },
  btnPrimary: { backgroundColor: '#2563eb', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  btnPrimaryText: { color: '#fff', fontWeight: '800' },
  btnGhost: { borderWidth: 1, borderColor: '#475569', backgroundColor: 'rgba(255,255,255,0.06)' },
  btnGhostText: { color: '#cbd5e1', fontWeight: '800' },
  note: { marginTop: 14, color: '#94a3b8' },
  orb: { position: 'absolute', width: 240, height: 240, borderRadius: 200, backgroundColor: '#2563eb22' },
  orb1: { top: -40, left: -30 },
  orb2: { bottom: -30, right: -40 },
});
