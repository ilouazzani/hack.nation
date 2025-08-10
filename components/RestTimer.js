import React from 'react';
import { View, Text } from 'react-native';
import { Button, Card, ProgressBar } from 'react-native-paper';

export default function RestTimer({ seconds = 60 }) {
  const [left, setLeft] = React.useState(0);
  const [running, setRunning] = React.useState(false);
  React.useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const id = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const rem = Math.max(0, seconds - elapsed);
      setLeft(rem);
      if (rem <= 0) setRunning(false);
    }, 250);
    return () => clearInterval(id);
  }, [running, seconds]);

  const pct = seconds ? (1 - left / seconds) : 0;
  return (
    <Card>
      <Card.Title title="Rest timer" subtitle={running ? `${left}s left` : 'Idle'} />
      <Card.Content>
        <ProgressBar progress={pct} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          <Button mode="contained" onPress={() => { setLeft(seconds); setRunning(true); }}>Start {seconds}s</Button>
          <Button onPress={() => setRunning(false)}>Pause</Button>
          <Button onPress={() => { setLeft(0); setRunning(false); }}>Reset</Button>
        </View>
      </Card.Content>
    </Card>
  );
}
