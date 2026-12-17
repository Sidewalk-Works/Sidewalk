import React, { ReactNode, useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { needsUpdate } from './version';

const STORE_URL = Platform.select({
  ios: 'https://apps.apple.com/search?term=Sidewalk',
  default: 'https://play.google.com/store/search?q=Sidewalk&c=apps',
});

export function UpdateGate({ url, version, children }: { url?: string; version: string; children: ReactNode }) {
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (url) void needsUpdate(url, version).then(setBlocked);
  }, [url, version]);

  if (!blocked) return <>{children}</>;
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header">Please update Sidewalk to keep using it.</Text>
      <TouchableOpacity accessibilityRole="link" style={styles.button} onPress={() => void Linking.openURL(STORE_URL)}>
        <Text>Open the store</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  button: { marginTop: 16, padding: 12 },
});
