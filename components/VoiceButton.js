// Bouton pour activer la commande vocale
import React, { useEffect, useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { recognizeVoice } from '../utils/voiceRecognition';
import { stopSpeech } from '../utils/tts';

export default function VoiceButton({ onVoiceCommand }) {
  const [listening, setListening] = useState(false);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!listening) return;
    let mounted = true;
    const tick = () => {
      if (!mounted) return;
      setPhase((p) => (p + 1) % 3);
      timer = setTimeout(tick, 180);
    };
    let timer = setTimeout(tick, 0);
    return () => { mounted = false; clearTimeout(timer); };
  }, [listening]);

  const handlePress = async () => {
    if (listening) return;
    setListening(true);
    try {
  // Barge-in: stop any ongoing TTS so the mic can take over
  try { stopSpeech(); } catch {}
      const command = await recognizeVoice({ locale: 'fr-FR' });
      if (command && onVoiceCommand) onVoiceCommand(command);
    } catch (e) {
      // ignore
    } finally {
      setListening(false);
    }
  };

  return (
    <TouchableOpacity style={[styles.button, listening && styles.buttonDisabled]} onPress={handlePress} disabled={listening}>
      {listening ? (
        <View style={styles.waveRow}>
          <View style={[styles.bar, phase === 0 && styles.barActive]} />
          <View style={[styles.bar, phase === 1 && styles.barActive]} />
          <View style={[styles.bar, phase === 2 && styles.barActive]} />
          <Text style={[styles.text, { marginLeft: 8 }]}>Écoute…</Text>
        </View>
      ) : (
        <Text style={styles.text}>🎤 Commande vocale</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { backgroundColor: '#007bff', padding: 12, borderRadius: 8, margin: 5, flexDirection: 'row', alignItems: 'center' },
  buttonDisabled: { opacity: 0.7 },
  text: { color: '#fff', fontWeight: 'bold' },
  waveRow: { flexDirection: 'row', alignItems: 'center' },
  bar: { width: 4, height: 10, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.45)', marginRight: 3 },
  barActive: { height: 16, backgroundColor: '#fff' },
});
