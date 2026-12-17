import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { checkDeviceIntegrity } from './integrity';

export function IntegrityWarning() {
  const [visible, setVisible] = useState(() => checkDeviceIntegrity().compromised);
  if (!visible) return null;
  return (
    <View accessibilityRole="alert" style={styles.banner}>
      <Text>This device appears to be rooted or jailbroken. Your account may be at higher risk.</Text>
      <TouchableOpacity accessibilityRole="button" onPress={() => setVisible(false)}>
        <Text style={styles.dismiss}>Dismiss</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { padding: 12, backgroundColor: '#fffbeb', borderColor: '#fde68a', borderWidth: 1 },
  dismiss: { marginTop: 8, fontWeight: '600' },
});
