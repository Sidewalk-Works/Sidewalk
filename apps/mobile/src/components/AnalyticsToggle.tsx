import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { isAnalyticsOptedOut, setAnalyticsOptOut } from '../utils/analytics';

const KEY = 'sidewalk_analytics_opt_out_v1';

/** Call once at startup, before the first `track()`. */
export async function loadAnalyticsChoice(): Promise<void> {
  setAnalyticsOptOut((await SecureStore.getItemAsync(KEY).catch(() => null)) === 'true');
}

export function AnalyticsToggle() {
  const [enabled, setEnabled] = useState(!isAnalyticsOptedOut());
  return (
    <View style={styles.row}>
      <Text>Share anonymous usage data</Text>
      <Switch
        accessibilityLabel="Share anonymous usage data"
        value={enabled}
        onValueChange={(next) => {
          setEnabled(next);
          setAnalyticsOptOut(!next);
          void SecureStore.setItemAsync(KEY, String(!next));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 24 },
});
