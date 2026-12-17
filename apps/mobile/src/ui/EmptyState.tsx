import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface EmptyStateProps {
  title: string;
  message?: string;
  illustration?: string;
}

export function EmptyState({ title, message, illustration = '📭' }: EmptyStateProps) {
  return (
    <View accessible accessibilityLabel={message ? `${title}. ${message}` : title} style={styles.container}>
      <Text style={styles.illustration} accessibilityElementsHidden importantForAccessibility="no">
        {illustration}
      </Text>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', padding: 32 },
  illustration: { fontSize: 48 },
  title: { marginTop: 12, fontSize: 17, fontWeight: '600' },
  message: { marginTop: 6, textAlign: 'center', color: '#64748b' },
});
