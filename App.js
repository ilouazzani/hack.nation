// Point d'entrée principal de l'application
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SafeAreaView, StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Provider as PaperProvider, Button, Snackbar } from 'react-native-paper';
import { lightTheme, darkTheme } from './utils/theme';
import Constants from 'expo-constants';
import CameraView from './components/CameraView';
import ExerciseProgram from './components/ExerciseProgram';
import VoiceButton from './components/VoiceButton';
import VoiceHistory from './components/VoiceHistory';
import ManualFeedbackButton from './components/ManualFeedbackButton';
import RecorderScreen from './components/RecorderScreen';
import ExercisePicker from './components/ExercisePicker';
import ExerciseDetails from './components/ExerciseDetails';
import AICoachScreen from './components/AICoachScreen';
import Landing from './components/Landing';
import CoachHub from './components/CoachHub';
import { saveProgram, loadProgram, saveExercise, loadExercise, saveThemeDark, loadThemeDark } from './utils/storage';
import { stopSpeech } from './utils/tts';
import { getElevenLabsUsage } from './utils/elevenLabs';

export default function App() {
  const [exercise, setExercise] = useState('squat');
  const [feedback, setFeedback] = useState('');
  const [program, setProgram] = useState({
    name: 'Squat',
    reps: 10,
    sets: 3,
  });
  const [showRecorder, setShowRecorder] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [voiceItems, setVoiceItems] = useState([]);
  const [useDark, setUseDark] = useState(false);
  const isExpoGo = !Constants?.appOwnership || Constants?.appOwnership === 'expo';
  const [safeMode, setSafeMode] = useState(isExpoGo); // désactive caméra/voix par défaut sous Expo Go

  // Timer pour auto-effacer le feedback
  const clearTimerRef = useRef(null);
  const [snack, setSnack] = useState({ visible: false, text: '' });

  const showFeedback = useCallback((msg) => {
    setFeedback(msg);
    setSnack({ visible: true, text: msg });
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    clearTimerRef.current = setTimeout(() => setFeedback(''), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    };
  }, []);

  useEffect(() => {
    (async () => {
      const [savedProgram, savedExercise, darkPref] = await Promise.all([loadProgram(), loadExercise(), loadThemeDark()]);
      if (savedProgram) setProgram(savedProgram);
      if (savedExercise) setExercise(savedExercise);
      if (typeof darkPref === 'boolean') setUseDark(darkPref);
    })();
  }, []);

  // Sélecteur d'exercice
  const EX_LABEL = {
    'squat': 'Squat',
    'lunge': 'Fente',
    'deadlift': 'Soulevé de terre',
    'push-up': 'Pompes',
    'rowing': 'Rowing',
    'shoulder_press': 'Développé épaules',
    'bicep_curl': 'Curl biceps',
    'plank': 'Gainage',
    'burpee': 'Burpee',
    'mountain_climber': 'Mountain Climbers',
  };
  const handleExerciseSelect = useCallback((exKey) => {
    const label = EX_LABEL[exKey] || exKey;
    setExercise(exKey);
    saveExercise(exKey);
    setProgram((p) => {
      const baseReps = exKey === 'plank' ? 30 : exKey === 'burpee' ? 8 : exKey === 'deadlift' ? 6 : 12;
      const next = { ...p, name: label, reps: baseReps };
      saveProgram(next);
      return next;
    });
    showFeedback(`Exercice: ${label}`);
  }, [showFeedback]);

  // Fonction pour adapter le programme selon le retour vocal (normalisé)
  const adaptProgram = useCallback(
    (voiceCommand) => {
      if (!voiceCommand) return;
      let text = String(voiceCommand).toLowerCase();
      try {
        text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // retire accents
      } catch {}

      setVoiceItems((arr) => [...arr, { role: 'user', text: voiceCommand }]);

      if (text.includes('fatigue')) {
        setProgram((p) => {
          const next = { ...p, reps: Math.max(5, p.reps - 2) };
          saveProgram(next);
          return next;
        });
  const msg = 'Réduction du nombre de répétitions.';
  showFeedback(msg);
  setVoiceItems((arr) => [...arr, { role: 'coach', text: msg }]);
      } else if (text.includes('facile')) {
        setProgram((p) => {
          const next = { ...p, reps: p.reps + 2 };
          saveProgram(next);
          return next;
        });
  const msg = 'Augmentation du nombre de répétitions.';
  showFeedback(msg);
  setVoiceItems((arr) => [...arr, { role: 'coach', text: msg }]);
      }
    },
    [showFeedback]
  );

  const appBody = (
    <SafeAreaView style={styles.container}>
      {/* Header + Toolbar (cachés sur l'écran d'accueil) */}
      {!showLanding && (
        <>
          <View style={styles.header}>
            <Text style={styles.brand}>CoachSport</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity onPress={() => setShowRecorder((v) => !v)}>
                <Text style={styles.headerLink}>{showRecorder ? '← Retour' : '🎙️ Enregistrer'}</Text>
              </TouchableOpacity>
              <View style={{ width: 12 }} />
              <TouchableOpacity onPress={() => setShowAI(true)}>
                <Text style={styles.headerLink}>🤖 Coach IA</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.toolbar}>
            <TouchableOpacity onPress={async () => {
              if (safeMode) {
                // Grouped permission ask: camera + mic
                try {
                  let ExpoCamera, ExpoAV;
                  try { ExpoCamera = require('expo-camera'); } catch {}
                  try { ExpoAV = require('expo-av'); } catch {}
                  const askCam = ExpoCamera?.Camera?.requestCameraPermissionsAsync || ExpoCamera?.requestCameraPermissionsAsync;
                  const askMic = ExpoAV?.Audio?.requestPermissionsAsync;
                  await Promise.all([
                    askCam?.(),
                    askMic?.(),
                  ]);
                } catch {}
              }
              setSafeMode((v) => !v);
            }}>
              <Text style={[styles.toolbarStatus, { color: safeMode ? '#ef4444' : '#10b981' }]}>
                {safeMode ? 'Mode sécurité: ON' : 'Mode sécurité: OFF'}
              </Text>
            </TouchableOpacity>
            <View style={{ height: 4 }} />
            <TouchableOpacity
              onPress={async () => {
                try {
                  const u = await getElevenLabsUsage();
                  const msg = `Crédits ElevenLabs aujourd'hui: ${u.used}/${u.limit} (reste ${u.remaining})`;
                  showFeedback(msg);
                } catch {}
              }}
            >
              <Text style={[styles.toolbarStatus, { color: '#2563eb' }]}>Voir crédits ElevenLabs</Text>
            </TouchableOpacity>
            <View style={{ height: 4 }} />
            <TouchableOpacity onPress={async () => { const next = !useDark; setUseDark(next); await saveThemeDark(next); }}>
              <Text style={[styles.toolbarStatus, { color: '#2563eb' }]}>{useDark ? 'Thème: Sombre' : 'Thème: Clair'}</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {showLanding ? (
        <Landing onStart={() => setShowLanding(false)} onOpenAI={() => { setShowLanding(false); setShowAI(true); stopSpeech(); }} />
      ) : showAI ? (
        <AICoachScreen
          onBack={() => setShowAI(false)}
          exercise={exercise}
          program={program}
          onAgentUpdate={(nextProgram) => {
            if (!nextProgram) return;
            saveProgram(nextProgram);
            setProgram(nextProgram);
            showFeedback(`Programme mis à jour: ${nextProgram.sets}x${nextProgram.reps}`);
          }}
        />
      ) : showRecorder ? (
        <RecorderScreen />
      ) : (
        <CoachHub
          exercise={exercise}
          program={program}
          onBack={() => setShowLanding(true)}
          showFeedback={showFeedback}
          onAgentProgram={(nextProgram) => {
            if (!nextProgram) return;
            saveProgram(nextProgram);
            setProgram(nextProgram);
            showFeedback(`Programme mis à jour: ${nextProgram.sets}x${nextProgram.reps}`);
          }}
        />
      )}
    </SafeAreaView>
  );

  return (
    <ErrorBoundary>
  <PaperProvider theme={useDark ? darkTheme : lightTheme}>
        {appBody}
        <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, text: '' })} duration={2500}>
          {snack.text}
        </Snackbar>
      </PaperProvider>
    </ErrorBoundary>
  );
}
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.warn('UI crashed:', error, info?.componentStack);
  }
  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 8 }}>Une erreur est survenue</Text>
          <Text style={{ color: '#555', textAlign: 'center' }}>Rélance l'app ou reviens en arrière. Les actions récentes sont sauvegardées.</Text>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', alignItems: 'center', paddingTop: 24 },
  header: { width: '100%', maxWidth: 980, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  brand: { fontSize: 20, fontWeight: '900', color: '#111827' },
  headerLink: { color: '#2563eb', fontWeight: '800' },
  toolbar: { width: '100%', maxWidth: 980, paddingHorizontal: 16, marginTop: 4, marginBottom: 8 },
  toolbarStatus: { fontWeight: '800' },
  title: { fontSize: 28, fontWeight: '800', marginVertical: 16, color: '#0f172a' },
  row: { flexDirection: 'row', marginTop: 20 },
  exerciseRow: { flexDirection: 'row', marginBottom: 10, gap: 10 },
  exerciseBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: '#cbd5e1', backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  exerciseBtnActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  exerciseBtnText: { color: '#0f172a', fontWeight: '700' },
  exerciseBtnTextActive: { color: '#fff' },
});
