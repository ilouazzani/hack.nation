// Ecran d'enregistrement des 3 phrases de secours
import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { registerFallback } from '../utils/audioFallback';

const PROMPTS = [
  { key: 'descends_un_peu_plus', label: 'Descends un peu plus.' },
  { key: 'attention_posture', label: 'Attention à ta posture !' },
  { key: 'bien_joue', label: 'Bien joué, continue !' },
];

export default function RecorderScreen() {
  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Enregistrement non disponible sur le Web</Text>
        <Text style={{ color: '#555' }}>
          Pour enregistrer des phrases, utilisez l'application sur un appareil mobile ou une build de développement.
        </Text>
      </View>
    );
  }

  const [perm, setPerm] = useState(false);
  const [recording, setRecording] = useState(null);
  const [status, setStatus] = useState('');
  const [currentKey, setCurrentKey] = useState(null);

  const requestPerm = async () => {
    const { status } = await Audio.requestPermissionsAsync();
    setPerm(status === 'granted');
  };

  const startRecording = async (key) => {
    try {
      if (!perm) await requestPerm();
      setCurrentKey(key);
      setStatus('Enregistrement…');
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await rec.startAsync();
      setRecording(rec);
    } catch (e) {
      setStatus('Erreur démarrage');
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) return;
      setStatus('Traitement…');
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      // Copie dans cacheDirectory avec nom par key
      const dest = FileSystem.cacheDirectory + `${currentKey}.m4a`;
      await FileSystem.copyAsync({ from: uri, to: dest });
      await registerFallback(currentKey, dest, 'fr');
      setStatus('Enregistré ✅');
    } catch (e) {
      setStatus('Erreur arrêt');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enregistre tes phrases de secours</Text>
      {PROMPTS.map((p) => (
        <View key={p.key} style={styles.row}>
          <Text style={styles.label}>{p.label}</Text>
          <View style={styles.btnRow}>
            <TouchableOpacity style={[styles.btn, styles.rec]} onPress={() => startRecording(p.key)}>
              <Text style={styles.btnText}>Rec</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, styles.stop, { marginLeft: 10 }]} onPress={stopRecording}>
              <Text style={styles.btnText}>Stop</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
      {!!status && <Text style={styles.status}>{status}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  title: { fontSize: 18, fontWeight: '700', marginBottom: 10 },
  row: { marginVertical: 8 },
  label: { marginBottom: 6 },
  btnRow: { flexDirection: 'row' },
  // add spacing via margins on children
  btn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  rec: { backgroundColor: '#ef4444' },
  stop: { backgroundColor: '#111827' },
  btnText: { color: '#fff', fontWeight: '700' },
  status: { marginTop: 12, color: '#10b981' },
});
