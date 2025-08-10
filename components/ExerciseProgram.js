// Affichage du programme d'exercices en cours
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function ExerciseProgram({ program, feedback }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Programme</Text>
      <View style={styles.rowBetween}>
        <Text style={styles.name}>{program.name}</Text>
        <View style={styles.pill}><Text style={styles.pillText}>{program.sets} x {program.reps}</Text></View>
      </View>
      <View style={styles.metaRow}>
        <View style={styles.metaBox}><Text style={styles.metaLabel}>Séries</Text><Text style={styles.metaValue}>{program.sets}</Text></View>
        <View style={styles.metaBox}><Text style={styles.metaLabel}>Répétitions</Text><Text style={styles.metaValue}>{program.reps}</Text></View>
      </View>
      {feedback ? <View style={styles.feedbackBox}><Text style={styles.feedback}>{feedback}</Text></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 680, backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 12, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  cardTitle: { fontSize: 14, letterSpacing: 1, textTransform: 'uppercase', color: '#64748b', marginBottom: 6 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  pill: { backgroundColor: '#eef2ff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillText: { color: '#3730a3', fontWeight: '700' },
  metaRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  metaBox: { flex: 1, backgroundColor: '#f8fafc', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  metaLabel: { fontSize: 12, color: '#64748b', marginBottom: 4 },
  metaValue: { fontSize: 18, fontWeight: '800', color: '#111827' },
  feedbackBox: { marginTop: 12, backgroundColor: '#fff7ed', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#fed7aa' },
  feedback: { color: '#9a3412', fontWeight: '700' },
});
