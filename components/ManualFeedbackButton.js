// Bouton manuel pour signaler une mauvaise posture
import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { sendVoiceFeedback } from '../utils/elevenLabs';

export default function ManualFeedbackButton({ setFeedback }) {
  const handlePress = () => {
    const msg = 'Mauvaise posture signalée manuellement.';
    setFeedback(msg);
    sendVoiceFeedback("Attention à ta posture !", 'attention_posture');
  };
  return (
    <TouchableOpacity style={styles.button} onPress={handlePress}>
      <Text style={styles.text}>⚠️ Mauvaise posture</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { backgroundColor: '#dc3545', padding: 12, borderRadius: 8, margin: 5 },
  text: { color: '#fff', fontWeight: 'bold' },
});
