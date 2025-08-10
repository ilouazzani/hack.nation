import React, { useState } from 'react';
import { View, StyleSheet, Platform, KeyboardAvoidingView } from 'react-native';
import { Appbar, Button, Card, Chip, List, Text, TextInput } from 'react-native-paper';
import { runAgent, getLLMCooldownRemaining } from '../utils/agent';

export default function AICoachScreen({ onBack, exercise, program, onAgentUpdate, profile }) {
  const [text, setText] = useState('');
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hi, I’m your AI coach. Ask me anything about form, training, or your program. Keep it short and I’ll be precise.' },
  ]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [warn, setWarn] = useState('');
  const suggestions = [
    'Can you fix my squat form?',
    'I feel tired—should I lower reps?',
    'How should I breathe on deadlifts?',
  ];

  const send = async () => {
    const t = text.trim();
    if (!t || loading) return;
    setText('');
    setMessages((m) => [...m, { role: 'user', text: t }]);
    setLoading(true);
    try {
      const ctx = { exercise, program, profile };
      const result = await runAgent(t, ctx);
      const reply = result?.message || '...';
      if (result?.program && typeof onAgentUpdate === 'function') {
        onAgentUpdate(result.program);
      }
      setMessages((m) => [...m, { role: 'ai', text: reply }]);
      if (result?.meta?.error) {
        setWarn('Gemini could not respond (using local coaching temporarily).');
        setTimeout(() => setWarn(''), 6000);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: 'height' })} style={{ flex: 1 }}>
      <Appbar.Header>
        <Appbar.BackAction onPress={onBack} />
        <Appbar.Content title="Coach IA" />
      </Appbar.Header>
      <View style={styles.container}>
        {!!warn && (
          <Card style={{ marginBottom: 8, backgroundColor: '#fee2e2' }}>
            <Card.Content>
              <Text style={{ color: '#7f1d1d' }}>{warn}</Text>
            </Card.Content>
          </Card>
        )}
  {getLLMCooldownRemaining() > 0 && (
          <Card style={{ marginBottom: 8, backgroundColor: '#fef3c7' }}>
            <Card.Content>
              <Text style={{ color: '#92400e' }}>
                Gemini is cooling down after rate limiting. Using local coaching for a few seconds.
              </Text>
            </Card.Content>
          </Card>
        )}
        <Card style={styles.card}>
          <Card.Content>
            {messages.map((m, idx) => (
              <List.Item
                key={idx}
                title={m.text}
                titleNumberOfLines={6}
                left={(props) => <List.Icon {...props} icon={m.role === 'ai' ? 'robot-happy-outline' : 'account-circle'} />}
              />
            ))}
            {loading && (
              <List.Item title="Coach is typing…" left={(p)=> <List.Icon {...p} icon="dots-horizontal" />} />
            )}
          </Card.Content>
        </Card>
        <View style={styles.inputRow}>
          <TextInput
            mode="outlined"
            style={{ flex: 1, marginRight: 8 }}
            placeholder="Pose ta question (FR)"
            value={text}
            onChangeText={setText}
            onSubmitEditing={send}
          />
          <Button mode="contained" onPress={send} loading={loading} disabled={loading}>
            Envoyer
          </Button>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {suggestions.map((s, i) => (
            <Chip key={i} onPress={() => setText(s)} icon="message-text-outline">{s}</Chip>
          ))}
        </View>
        {listening && (
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <PulseDot delay={0} />
              <PulseDot delay={120} />
              <PulseDot delay={240} />
            </View>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  card: { flex: 1, marginBottom: 12 },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
});

function PulseDot({ delay = 0 }) {
  const [scale, setScale] = React.useState(1);
  React.useEffect(() => {
    let mounted = true;
    const loop = () => {
      if (!mounted) return;
      setScale(1.2);
      setTimeout(()=> mounted && setScale(1), 260);
      setTimeout(loop, 520 + delay);
    };
    const t = setTimeout(loop, delay);
    return () => { mounted = false; clearTimeout(t); };
  }, [delay]);
  return <View style={{ width: 10, height: 10, borderRadius: 10, backgroundColor: '#2563eb', transform: [{ scale }] }} />;
}
