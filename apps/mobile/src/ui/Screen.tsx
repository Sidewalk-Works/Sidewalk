import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useScreenProtection } from '../hooks/useScreenProtection';

/** Set `sensitive` on screens showing account or report details. */
export function Screen({ children, sensitive = false }: { children: ReactNode; sensitive?: boolean }) {
  const { obscured } = useScreenProtection(sensitive);
  return (
    <View style={styles.screen}>
      {children}
      {obscured && <View testID="privacy-cover" style={styles.cover} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  cover: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#ffffff' },
});
