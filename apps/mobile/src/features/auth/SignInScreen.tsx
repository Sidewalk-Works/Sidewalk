import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from './AuthProvider';

export function SignInScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    signIn(email.trim(), password).catch((e: Error) => setError(e.message));
  };

  return (
    <View style={styles.form}>
      <Text accessibilityRole="header">Sign in</Text>
      <TextInput testID="sign-in-email" accessibilityLabel="Email" placeholder="Email" style={styles.input}
        autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput testID="sign-in-password" accessibilityLabel="Password" placeholder="Password" style={styles.input}
        secureTextEntry value={password} onChangeText={setPassword} />
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      <TouchableOpacity testID="sign-in-submit" accessibilityRole="button" style={styles.button} onPress={submit}>
        <Text>Sign in</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { flex: 1, justifyContent: 'center', padding: 24, gap: 12 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 12 },
  button: { borderWidth: 1, borderRadius: 8, padding: 12, alignItems: 'center' },
});
