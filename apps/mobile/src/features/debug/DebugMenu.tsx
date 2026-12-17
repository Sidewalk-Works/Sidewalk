import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import Constants from 'expo-constants';
import { Screen } from '../../ui/Screen';
import { clearRegistration, getStoredRegistration } from '../../services/pushRegistrationService';
import { resetOnboarding } from '../onboarding/onboardingStore';

const mask = (token: string | null | undefined) => (token ? `…${token.slice(-6)}` : 'none');

export default function DebugMenu({ onClose }: { onClose: () => void }) {
  const [message, setMessage] = useState('');
  const rows = [
    ['API URL', process.env.EXPO_PUBLIC_API_URL ?? 'not set'],
    ['Push token', mask(getStoredRegistration()?.deviceToken)],
    ['App version', Constants.expoConfig?.version ?? 'unknown'],
  ];
  const action = (label: string, run: () => void | Promise<void>) => (
    <TouchableOpacity
      accessibilityRole="button"
      style={styles.button}
      onPress={async () => {
        await run();
        setMessage(`${label}: done`);
      }}
    >
      <Text>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Screen>
      {rows.map(([name, value]) => (
        <Text key={name} selectable>{`${name}: ${value}`}</Text>
      ))}
      {action('Clear push cache', clearRegistration)}
      {action('Reset onboarding', () => resetOnboarding())}
      <Text accessibilityLiveRegion="polite">{message}</Text>
      <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={onClose}>
        <Text>Close</Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  button: { marginTop: 12, padding: 12, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, alignItems: 'center' },
});
