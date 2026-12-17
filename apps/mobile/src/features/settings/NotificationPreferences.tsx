import React, { useState } from 'react';
import { StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NotificationPreferences,
  loadNotificationPreferences,
  saveNotificationPreferences,
} from '../../services/pushRegistrationService';

/** Quiet hours and per-category notification preferences (#1577, #1579). */
export function NotificationPreferencesScreen() {
  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFERENCES);
  const [loaded, setLoaded] = useState(false);

  if (!loaded) {
    setPrefs(loadNotificationPreferences());
    setLoaded(true);
  }

  const update = (next: NotificationPreferences) => {
    setPrefs(next);
    saveNotificationPreferences(next);
  };

  const setTime = (edge: 'start' | 'end') => (value: string) =>
    update({
      ...prefs,
      quietHours: { ...prefs.quietHours, [edge]: value.trim() || prefs.quietHours[edge] },
    });

  const toggleCategory = (key: keyof NotificationPreferences['categories']) => (value: boolean) =>
    update({ ...prefs, categories: { ...prefs.categories, [key]: value } });

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.heading}>Quiet hours</Text>
      <View style={styles.row}>
        <Text style={styles.label}>Suppress pushes during quiet hours</Text>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel="Quiet hours"
          accessibilityState={{ checked: prefs.quietHours.enabled }}
          value={prefs.quietHours.enabled}
          onValueChange={(enabled) => update({ ...prefs, quietHours: { ...prefs.quietHours, enabled } })}
        />
      </View>
      {prefs.quietHours.enabled ? (
        <View style={styles.row}>
          <TextInput
            accessibilityLabel="Quiet hours start"
            value={prefs.quietHours.start}
            onChangeText={setTime('start')}
            style={styles.timeInput}
            keyboardType="numbers-and-punctuation"
          />
          <Text style={styles.label}>to</Text>
          <TextInput
            accessibilityLabel="Quiet hours end"
            value={prefs.quietHours.end}
            onChangeText={setTime('end')}
            style={styles.timeInput}
            keyboardType="numbers-and-punctuation"
          />
        </View>
      ) : null}

      <Text accessibilityRole="header" style={styles.heading}>Categories</Text>
      <View style={styles.row}>
        <Text style={styles.label}>Report updates</Text>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel="Report update notifications"
          accessibilityState={{ checked: prefs.categories.reports }}
          value={prefs.categories.reports}
          onValueChange={toggleCategory('reports')}
        />
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Case updates</Text>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel="Case update notifications"
          accessibilityState={{ checked: prefs.categories.cases }}
          value={prefs.categories.cases}
          onValueChange={toggleCategory('cases')}
        />
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>System messages</Text>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel="System message notifications"
          accessibilityState={{ checked: prefs.categories.system }}
          value={prefs.categories.system}
          onValueChange={toggleCategory('system')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 8 },
  heading: { fontSize: 17, fontWeight: '600', marginTop: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, gap: 12 },
  label: { flex: 1, fontSize: 14 },
  timeInput: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 8, width: 96, textAlign: 'center' },
});
