import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { MobileClient, User } from '../../api/mobileClient';
import { getStorage } from '../../storage/storage';

const THEME_KEY = 'sidewalk_theme_v1';
const LANGUAGE_KEY = 'sidewalk_language_v1';

const PERMISSIONS_EXPLANATION = [
  {
    permission: 'Location',
    why: 'Used only while you create a report, to attach the position of the problem you are reporting.',
    when: 'On demand, when you open the report form.',
  },
  {
    permission: 'Camera and photos',
    why: 'Used to attach photos to your reports so responders can see the issue.',
    when: 'On demand, when you choose to add a photo.',
  },
  {
    permission: 'Notifications',
    why: 'Used to deliver updates about reports and cases you follow. You can opt out of push at any time.',
    when: 'Only after you accept the prompt; quiet hours and category preferences apply.',
  },
] as const;

/**
 * Settings screen with theme, language, notifications and about sections (#1599),
 * privacy and permissions explanations (#1603), account deletion and data export
 * entry points (#1601), and profile editing via PATCH /api/users/me (#1597).
 */
export function SettingsScreen({
  client,
  initialSection = 'settings',
}: {
  client: MobileClient;
  initialSection?: 'settings' | 'privacy';
}) {
  const [section, setSection] = useState<'settings' | 'privacy'>(initialSection);
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [accountMessage, setAccountMessage] = useState('');
  const [theme, setTheme] = useState('system');
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    setTheme(getStorage().getItem(THEME_KEY) ?? 'system');
    setLanguage(getStorage().getItem(LANGUAGE_KEY) ?? 'en');
    client.me().then(
      (me) => {
        setUser(me);
        setDisplayName(me.displayName);
        setEmail(me.email);
      },
      (e: Error) => setProfileMessage(e.message),
    );
  }, [client]);

  const saveProfile = () => {
    setProfileMessage('');
    client.updateMe({ displayName: displayName.trim(), email: email.trim() }).then(
      (me) => {
        setUser(me);
        setProfileMessage('Profile saved.');
      },
      (e: Error) => setProfileMessage(e.message),
    );
  };

  const deleteAccount = () => {
    setAccountMessage('');
    Alert.alert('Delete account', 'This permanently deletes your account and reports. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete account',
        style: 'destructive',
        onPress: () => {
          client.requestAccountDeletion().then(
            () => setAccountMessage('Deletion requested. You will receive a confirmation.'),
            (e: Error) => setAccountMessage(e.message),
          );
        },
      },
    ]);
  };

  const exportData = () => {
    setAccountMessage('');
    client.requestDataExport().then(
      () => setAccountMessage('Export requested. You will receive a download link by email.'),
      (e: Error) => setAccountMessage(e.message),
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text accessibilityRole="header" style={styles.heading}>
        {section === 'privacy' ? 'Privacy & permissions' : 'Settings'}
      </Text>

      <View style={styles.tabs}>
        <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: section === 'settings' }}
          style={styles.tab} onPress={() => setSection('settings')}>
          <Text>Settings</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: section === 'privacy' }}
          style={styles.tab} onPress={() => setSection('privacy')}>
          <Text>Privacy & permissions</Text>
        </TouchableOpacity>
      </View>

      {section === 'settings' ? (
        <>
          <Text accessibilityRole="header" style={styles.section}>Profile</Text>
          <Text style={styles.label}>Display name</Text>
          <TextInput accessibilityLabel="Display name" value={displayName} onChangeText={setDisplayName} style={styles.input} />
          <Text style={styles.label}>Email</Text>
          <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} style={styles.input}
            autoCapitalize="none" keyboardType="email-address" />
          <TouchableOpacity accessibilityRole="button" style={styles.button} onPress={saveProfile}>
            <Text style={styles.buttonText}>Save profile</Text>
          </TouchableOpacity>
          {profileMessage ? <Text accessibilityRole="alert" style={styles.message}>{profileMessage}</Text> : null}
          {user ? <Text style={styles.meta}>Signed in as {user.role.toLowerCase()}</Text> : null}

          <Text accessibilityRole="header" style={styles.section}>Theme</Text>
          {['system', 'light', 'dark'].map((option) => (
            <TouchableOpacity key={option} accessibilityRole="radio" accessibilityState={{ selected: theme === option }}
              style={styles.row} onPress={() => { setTheme(option); getStorage().setItem(THEME_KEY, option); }}>
              <Text>{option === 'system' ? 'Match system' : option}</Text>
            </TouchableOpacity>
          ))}

          <Text accessibilityRole="header" style={styles.section}>Language</Text>
          <TouchableOpacity accessibilityRole="radio" accessibilityState={{ selected: language === 'en' }}
            style={styles.row} onPress={() => { setLanguage('en'); getStorage().setItem(LANGUAGE_KEY, 'en'); }}>
            <Text>English</Text>
          </TouchableOpacity>

          <Text accessibilityRole="header" style={styles.section}>Notifications</Text>
          <Text style={styles.meta}>Push opt-out, quiet hours and category preferences live here once push lands.</Text>

          <Text accessibilityRole="header" style={styles.section}>About</Text>
          <Text style={styles.meta}>Sidewalk mobile 0.1.0. Report problems from your street and follow how they get fixed.</Text>
        </>
      ) : (
        <>
          <Text accessibilityRole="header" style={styles.section}>How permissions are used</Text>
          {PERMISSIONS_EXPLANATION.map((item) => (
            <View key={item.permission} style={styles.permissionCard}>
              <Text style={styles.permissionTitle}>{item.permission}</Text>
              <Text style={styles.permissionBody}>{item.why}</Text>
              <Text style={styles.permissionWhen}>{item.when}</Text>
            </View>
          ))}
          <Text style={styles.meta}>You can revoke any permission in system settings at any time; the app keeps working with reduced features.</Text>
        </>
      )}

      <Text accessibilityRole="header" style={styles.section}>Account</Text>
      <TouchableOpacity accessibilityRole="button" style={styles.link} onPress={exportData}>
        <Text style={styles.linkText}>Export my data</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" style={styles.dangerLink} onPress={deleteAccount}>
        <Text style={styles.dangerText}>Delete my account</Text>
      </TouchableOpacity>
      {accountMessage ? <Text accessibilityRole="alert" style={styles.message}>{accountMessage}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12 },
  heading: { fontSize: 22, fontWeight: '700' },
  section: { fontSize: 17, fontWeight: '600', marginTop: 20 },
  tabs: { flexDirection: 'row', gap: 12, marginVertical: 8 },
  tab: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  label: { fontSize: 12, color: '#64748b' },
  input: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 12 },
  row: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  button: { backgroundColor: '#1d4ed8', borderRadius: 8, padding: 12, alignItems: 'center' },
  buttonText: { color: '#ffffff', fontWeight: '600' },
  message: { color: '#b91c1c' },
  meta: { color: '#64748b', fontSize: 13 },
  permissionCard: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 12, gap: 4 },
  permissionTitle: { fontWeight: '600' },
  permissionBody: { color: '#475569', fontSize: 13 },
  permissionWhen: { color: '#64748b', fontSize: 12 },
  link: { paddingVertical: 8 },
  linkText: { color: '#1d4ed8' },
  dangerLink: { paddingVertical: 8 },
  dangerText: { color: '#b91c1c' },
});
