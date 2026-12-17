import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Screen } from '../../ui/Screen';

export const ONBOARDING_STEPS = [
  { title: 'Report an issue', body: 'Tell your community about a problem on your street.' },
  { title: 'Follow the case', body: 'See how each report moves from open to resolved.' },
  { title: 'Stay notified', body: 'Turn on notifications to hear about updates.' },
] as const;

export function Onboarding({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const step = ONBOARDING_STEPS[index]!;
  const last = index === ONBOARDING_STEPS.length - 1;

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>{step.title}</Text>
      <Text style={styles.body}>{step.body}</Text>
      <View
        accessible
        accessibilityLabel={`Step ${index + 1} of ${ONBOARDING_STEPS.length}`}
        style={styles.dots}
      >
        {ONBOARDING_STEPS.map((s, i) => (
          <View key={s.title} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>
      <TouchableOpacity
        testID="onboarding-next"
        accessibilityRole="button"
        style={styles.button}
        onPress={() => (last ? onDone() : setIndex(index + 1))}
      >
        <Text style={styles.buttonText}>{last ? 'Get started' : 'Next'}</Text>
      </TouchableOpacity>
      {!last && (
        <TouchableOpacity testID="onboarding-skip" accessibilityRole="button" style={styles.skip} onPress={onDone}>
          <Text>Skip</Text>
        </TouchableOpacity>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  body: { marginTop: 12, textAlign: 'center', color: '#475569' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#cbd5e1' },
  dotActive: { backgroundColor: '#3b82f6' },
  button: { backgroundColor: '#3b82f6', padding: 14, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  skip: { padding: 14, alignItems: 'center' },
});
