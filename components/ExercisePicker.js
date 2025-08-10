// ExercisePicker: catégories de muscles + grille d'exercices
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

const GROUPS = [
  { id: 'full', name: 'Full body' },
  { id: 'jambes', name: 'Jambes' },
  { id: 'poitrine', name: 'Poitrine' },
  { id: 'dos', name: 'Dos' },
  { id: 'epaules', name: 'Épaules' },
  { id: 'bras', name: 'Bras' },
  { id: 'abdos', name: 'Abdos' },
];

const EXERCISES = [
  { key: 'squat', label: 'Squat', group: 'jambes', icon: (p) => <MaterialCommunityIcons name="weight-lifter" size={22} {...p} /> },
  { key: 'lunge', label: 'Fente', group: 'jambes', icon: (p) => <Ionicons name="walk" size={22} {...p} /> },
  { key: 'deadlift', label: 'Soulevé de terre', group: 'jambes', icon: (p) => <MaterialCommunityIcons name="dumbbell" size={22} {...p} /> },
  { key: 'push-up', label: 'Pompes', group: 'poitrine', icon: (p) => <MaterialCommunityIcons name="arm-flex" size={22} {...p} /> },
  { key: 'rowing', label: 'Rowing', group: 'dos', icon: (p) => <MaterialCommunityIcons name="rowing" size={22} {...p} /> },
  { key: 'shoulder_press', label: 'Développé épaules', group: 'epaules', icon: (p) => <MaterialCommunityIcons name="alpha-d-box" size={22} {...p} /> },
  { key: 'bicep_curl', label: 'Curl biceps', group: 'bras', icon: (p) => <MaterialCommunityIcons name="arm-flex-outline" size={22} {...p} /> },
  { key: 'plank', label: 'Gainage', group: 'abdos', icon: (p) => <MaterialCommunityIcons name="yoga" size={22} {...p} /> },
  { key: 'burpee', label: 'Burpee', group: 'full', icon: (p) => <MaterialCommunityIcons name="run-fast" size={22} {...p} /> },
  { key: 'mountain_climber', label: 'Mountain Climbers', group: 'full', icon: (p) => <MaterialCommunityIcons name="run" size={22} {...p} /> },
];

export default function ExercisePicker({ selected, onSelect }) {
  const [group, setGroup] = useState('jambes');
  const items = useMemo(() => EXERCISES.filter((e) => group === 'full' || e.group === group || e.group === 'full'), [group]);

  return (
    <View style={{ width: '100%', maxWidth: 980 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ paddingHorizontal: 16 }} contentContainerStyle={{ paddingVertical: 6 }}>
        {GROUPS.map((g) => (
          <TouchableOpacity key={g.id} onPress={() => setGroup(g.id)} style={[styles.groupPill, group === g.id && styles.groupPillActive]}>
            <Text style={[styles.groupPillText, group === g.id && styles.groupPillTextActive]}>{g.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.grid}>
        {items.map((e) => {
          const active = selected === e.key;
          return (
            <TouchableOpacity key={e.key} style={[styles.card, active && styles.cardActive]} onPress={() => onSelect?.(e)}>
              <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
                {e.icon({ color: active ? '#1d4ed8' : '#334155' })}
              </View>
              <Text style={[styles.cardLabel, active && styles.cardLabelActive]}>{e.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  groupPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: '#e2e8f0', marginRight: 8 },
  groupPillActive: { backgroundColor: '#1d4ed8' },
  groupPillText: { color: '#0f172a', fontWeight: '700' },
  groupPillTextActive: { color: '#fff' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 12, marginTop: 12 },
  card: { width: '31.5%', minWidth: 180, flexGrow: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  cardActive: { borderColor: '#1d4ed8', shadowOpacity: 0.12 },
  iconWrap: { width: 36, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9', marginBottom: 8 },
  iconWrapActive: { backgroundColor: '#dbeafe' },
  cardLabel: { color: '#0f172a', fontWeight: '800' },
  cardLabelActive: { color: '#1d4ed8' },
});
