import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Card, Chip, Button, SegmentedButtons, Switch } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CameraView from './CameraView';
import ExerciseDetails from './ExerciseDetails';
import ExerciseProgram from './ExerciseProgram';
import AICoachScreen from './AICoachScreen';
import VoiceButton from './VoiceButton';
import ManualFeedbackButton from './ManualFeedbackButton';
import RestTimer from './RestTimer';
import { checkProxyHealth, checkGemini, checkExerciseDB } from '../utils/health';
import { getDemoMode, setDemoMode } from '../utils/config';

export default function CoachHub({ exercise, program, onBack, showFeedback, onAgentProgram }) {
  const [aiOpen, setAiOpen] = useState(false);
  const [status, setStatus] = useState({ proxy: null, gemini: null, exdb: null });
  const [persona, setPersona] = useState('balanced');
  const [demo, setDemo] = useState(getDemoMode());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [p, g, e] = await Promise.all([checkProxyHealth(), checkGemini(), checkExerciseDB()]);
      if (!cancelled) setStatus({ proxy: p, gemini: g, exdb: e });
  try { const saved = await AsyncStorage.getItem('coach.persona'); if (saved) setPersona(saved); } catch {}
    })();
  const id = setInterval(async () => {
      const [p, g, e] = await Promise.all([checkProxyHealth(), checkGemini(), checkExerciseDB()]);
      if (!cancelled) setStatus({ proxy: p, gemini: g, exdb: e });
  }, 20000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  if (aiOpen) {
    return (
      <AICoachScreen
        onBack={() => setAiOpen(false)}
        exercise={exercise}
        program={program}
        onAgentUpdate={onAgentProgram}
        profile={{ persona }}
      />
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.statusRow}>
        <Chip icon={status.proxy?.ok ? 'check-circle' : 'alert-circle'} style={styles.chip} textStyle={styles.chipText}>
          Proxy {status.proxy?.ok ? 'OK' : 'OFF'}
        </Chip>
        <Chip icon={status.gemini?.ok ? 'google' : 'alert-circle'} style={styles.chip} textStyle={styles.chipText}>
          Gemini {status.gemini?.ok ? 'OK' : 'ERR'}
        </Chip>
        <Chip icon={status.exdb?.ok ? 'database' : 'alert-circle'} style={styles.chip} textStyle={styles.chipText}>
          ExerciseDB {status.exdb?.ok ? 'OK' : 'ERR'}
        </Chip>
      </View>

      <Text style={styles.title}>Entraînement en direct</Text>
      <CameraView exercise={exercise} setFeedback={showFeedback} />

      <ExerciseProgram program={program} />
      <ExerciseDetails exerciseKey={exercise} exerciseName={program?.name} />

      <View style={{ width: '100%', maxWidth: 680, marginTop: 12 }}>
        <RestTimer seconds={60} />
      </View>

      <Card style={styles.actions}>
        <Card.Content>
          <Text style={styles.actionsTitle}>Contrôle vocal / coaching</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <Text style={{ marginRight: 8, fontWeight: '700' }}>Demo mode</Text>
            <Switch value={demo} onValueChange={(v)=> { setDemo(v); setDemoMode(v); }} />
          </View>
          <SegmentedButtons
            value={persona}
            onValueChange={async (v) => { setPersona(v); try { await AsyncStorage.setItem('coach.persona', v); } catch {} }}
            buttons={[
              { value: 'balanced', label: 'Balanced' },
              { value: 'high-energy', label: 'High energy' },
              { value: 'technical', label: 'Technical' },
            ]}
            style={{ marginTop: 8 }}
          />
          <View style={{ flexDirection: 'row', marginTop: 8 }}>
            <VoiceButton onVoiceCommand={(t)=> showFeedback(`Commande: ${t}`)} />
            <ManualFeedbackButton setFeedback={(msg)=> showFeedback(msg)} />
          </View>
          <Button style={{ marginTop: 8 }} mode="contained" onPress={() => setAiOpen(true)}>Open AI Coach</Button>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, alignItems: 'center' },
  statusRow: { flexDirection: 'row', width: '100%', maxWidth: 980, justifyContent: 'flex-start', marginBottom: 6 },
  chip: { marginRight: 6 },
  chipText: { fontWeight: '700' },
  title: { width: '100%', maxWidth: 980, fontSize: 22, fontWeight: '900', marginVertical: 10 },
  actions: { width: '100%', maxWidth: 680, marginTop: 12 },
});
