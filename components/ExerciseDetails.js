import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, Platform, Linking } from 'react-native';
import { Card, Button } from 'react-native-paper';
import { getExerciseById, searchExercisesByName, guessYoutubeSearch } from '../utils/exerciseDb';
import { getYouTubeIdForExercise, searchYouTubeIdFallback } from '../utils/youtubeMap';

export default function ExerciseDetails({ exerciseKey, exerciseName }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setError('');
      setData(null);
      setLoading(true);
      try {
        // Try by name first (best effort)
  if (exerciseName) {
          const list = await searchExercisesByName(exerciseName);
          if (!cancelled && Array.isArray(list) && list.length) {
            setData(list[0]);
            return;
          }
        }
        // Fallback: if the key looks like an ID (32+ chars), try by ID
        if (exerciseKey && exerciseKey.length > 16) {
          const item = await getExerciseById(exerciseKey);
          if (!cancelled && item) setData(item);
        }
  } catch (e) {
        if (!cancelled) setError('Impossible de charger les détails.');
  } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [exerciseKey]);

  const [ytIdState, setYtIdState] = useState(null);
  const youTubeUrl = guessYoutubeSearch(exerciseName || exerciseKey);
  const ytIdCurated = getYouTubeIdForExercise(exerciseKey, exerciseName);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setYtIdState(ytIdCurated || null);
      if (!ytIdCurated && exerciseName) {
        const found = await searchYouTubeIdFallback(exerciseName);
        if (!cancelled && found) setYtIdState(found);
      }
    })();
    return () => { cancelled = true; };
  }, [exerciseKey, exerciseName]);

  return (
    <Card style={styles.card}>
      <Card.Title title="Détails de l'exercice" subtitle={data?.bodyPart ? `Zone: ${data.bodyPart}` : undefined} />
      <Card.Content>
        {loading ? (
          <View>
            <View style={styles.skelGif} />
            <View style={{ height: 8 }} />
            <View style={styles.skelLine} />
            <View style={[styles.skelLine, { width: '60%' }]} />
          </View>
        ) : data?.gifUrl ? (
          <Image source={{ uri: data.gifUrl }} style={styles.gif} resizeMode="contain" />
        ) : (
          <View style={styles.gifPlaceholder}><Text style={{ color: '#64748b' }}>GIF non disponible</Text></View>
        )}
        <View style={{ height: 8 }} />
        <Text style={styles.title}>{data?.name || exerciseName}</Text>
        <Text style={styles.muted}>Cible: {data?.target || '—'} | Muscle: {data?.secondaryMuscles?.join(', ') || '—'}</Text>
  {Array.isArray(data?.instructions) && data.instructions.length ? (
          <View style={{ marginTop: 8 }}>
            {data.instructions.slice(0, 5).map((line, i) => (
              <Text key={i} style={styles.instruction}>• {line}</Text>
            ))}
          </View>
        ) : (
          <Text style={{ color: '#64748b', marginTop: 8 }}>Instructions non disponibles.</Text>
        )}
        {error ? <Text style={{ color: '#b91c1c', marginTop: 8 }}>{error}</Text> : null}
      </Card.Content>
      <Card.Actions>
        {Platform.OS === 'web' ? (
          <View style={{ width: '100%' }}>
            <View style={styles.playerWrap}>
              <iframe
                title="demo"
                width="100%"
                height="100%"
                src={ytIdState
                  ? `https://www.youtube-nocookie.com/embed/${ytIdState}?rel=0&modestbranding=1&playsinline=1`
                  : `https://www.youtube-nocookie.com/embed?rel=0&modestbranding=1&playsinline=1&listType=search&list=${encodeURIComponent((exerciseName || exerciseKey) + ' exercise tutorial')}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                style={{ border: 0, borderRadius: 12 }}
              />
            </View>
            <View style={{ marginTop: 8, alignItems: 'flex-end' }}>
              <Button mode="text" onPress={() => window.open(youTubeUrl, '_blank')}>Ouvrir sur YouTube</Button>
            </View>
          </View>
        ) : (
          <Button onPress={() => Linking.openURL(youTubeUrl)}>Ouvrir une vidéo YouTube</Button>
        )}
      </Card.Actions>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', maxWidth: 680, marginTop: 12 },
  gif: { width: '100%', height: 200, backgroundColor: '#fff' },
  gifPlaceholder: { width: '100%', height: 200, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  skelGif: { width: '100%', height: 200, borderRadius: 8, backgroundColor: '#e5e7eb' },
  skelLine: { height: 14, borderRadius: 7, backgroundColor: '#e5e7eb', marginTop: 6, width: '82%' },
  title: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  muted: { color: '#64748b', marginTop: 2 },
  instruction: { color: '#0f172a', marginTop: 4 },
  playerWrap: { width: '100%', aspectRatio: 16/9, backgroundColor: '#000', borderRadius: 12, overflow: 'hidden' },
});
