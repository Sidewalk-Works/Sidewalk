import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** Widest the content column gets, so tablets don't stretch phone layouts. */
export const MAX_CONTENT_WIDTH = 640;

export function Screen({ children }: { children: ReactNode }) {
  return (
    <View style={styles.outer}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  inner: { width: '100%', maxWidth: MAX_CONTENT_WIDTH },
});
