import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

export default function VoiceHistory({ items = [] }) {
  if (!items.length) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Historique vocal</Text>
      <ScrollView style={{ maxHeight: 160 }}>
        {items.slice(-6).reverse().map((it, i) => (
          <View key={i} style={styles.row}>
            <Text style={[styles.badge, { backgroundColor: it.role === 'user' ? '#2563eb' : '#059669' }]}>{it.role === 'user' ? 'Moi' : 'Coach'}</Text>
            <Text style={styles.text}>{it.text}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 680, backgroundColor: '#fff', borderRadius: 12, padding: 12, marginTop: 10, borderWidth: 1, borderColor: '#e5e7eb' },
  title: { fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginVertical: 6 },
  badge: { color: '#fff', fontWeight: '800', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  text: { color: '#111827', flex: 1 },
});
