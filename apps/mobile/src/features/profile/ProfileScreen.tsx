import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { MobileClient, User } from '../../api/mobileClient';

/** Profile screen backed by `GET /api/users/me` (#1595). */
export function ProfileScreen({ client }: { client: MobileClient }) {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    client.me().then(setUser, (e: Error) => setError(e.message));
  }, [client]);

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>Profile</Text>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {user ? (
        <View>
          <Text style={styles.label}>Display name</Text>
          <Text style={styles.value}>{user.displayName}</Text>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{user.email}</Text>
          <Text style={styles.label}>Role</Text>
          <Text style={styles.value}>{user.role}</Text>
        </View>
      ) : !error ? (
        <Text style={styles.value}>Loading…</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  title: { fontSize: 22, fontWeight: '700' },
  label: { fontSize: 12, color: '#64748b', marginTop: 8 },
  value: { fontSize: 16 },
  error: { color: '#b91c1c' },
});
