// Persistance locale avec AsyncStorage
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  program: 'coach.program.v1',
  exercise: 'coach.exercise.v1',
  theme: 'coach.theme.dark.v1',
  profile: 'coach.profile.v1',
};

export async function saveProgram(program) {
  try {
    await AsyncStorage.setItem(KEYS.program, JSON.stringify(program));
  } catch {}
}

export async function loadProgram() {
  try {
    const v = await AsyncStorage.getItem(KEYS.program);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}

export async function saveExercise(exercise) {
  try {
    await AsyncStorage.setItem(KEYS.exercise, String(exercise || ''));
  } catch {}
}

export async function loadExercise() {
  try {
    const v = await AsyncStorage.getItem(KEYS.exercise);
    return v || null;
  } catch {
    return null;
  }
}

export async function saveThemeDark(enabled) {
  try { await AsyncStorage.setItem(KEYS.theme, enabled ? '1' : '0'); } catch {}
}

export async function loadThemeDark() {
  try {
    const v = await AsyncStorage.getItem(KEYS.theme);
    return v === '1';
  } catch { return false; }
}

export async function saveProfile(profile) {
  try { await AsyncStorage.setItem(KEYS.profile, JSON.stringify(profile || {})); } catch {}
}

export async function loadProfile() {
  try {
    const v = await AsyncStorage.getItem(KEYS.profile);
    return v ? JSON.parse(v) : null;
  } catch { return null; }
}
