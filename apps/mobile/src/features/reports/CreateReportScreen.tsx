import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { Category, MobileClient } from '../../api/mobileClient';

const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r % 4) + 8).toString(16);
  });

export function CreateReportScreen({ client }: { client: MobileClient }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [message, setMessage] = useState('');
  const requestId = useRef(uuid());

  useEffect(() => {
    client.categories().then(setCategories, (e: Error) => setMessage(e.message));
  }, [client]);

  const submit = () => {
    setMessage('');
    client
      .createReport({
        title,
        description,
        categorySlug: category,
        latitude: latitude.trim() ? Number(latitude) : NaN,
        longitude: longitude.trim() ? Number(longitude) : NaN,
        clientRequestId: requestId.current,
      })
      .then(
        ({ reference }) => {
          requestId.current = uuid();
          setMessage(`Report submitted: ${reference}`);
        },
        (e: Error) => setMessage(e.message),
      );
  };

  const field = (testID: string, label: string, value: string, set: (v: string) => void) => (
    <TextInput testID={testID} accessibilityLabel={label} placeholder={label} style={styles.input}
      value={value} onChangeText={set} />
  );

  return (
    <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header">New report</Text>
      {field('report-title', 'Title (8+ characters)', title, setTitle)}
      {field('report-description', 'Description (20+ characters)', description, setDescription)}
      {field('report-latitude', 'Latitude', latitude, setLatitude)}
      {field('report-longitude', 'Longitude', longitude, setLongitude)}
      {categories.map((c) => (
        <TouchableOpacity key={c.slug} testID={`category-${c.slug}`} accessibilityRole="radio"
          accessibilityState={{ selected: category === c.slug }} style={styles.button} onPress={() => setCategory(c.slug)}>
          <Text>{category === c.slug ? `✓ ${c.name}` : c.name}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity testID="report-submit" accessibilityRole="button" style={styles.button} onPress={submit}>
        <Text>Submit report</Text>
      </TouchableOpacity>
      {message ? <Text accessibilityRole="alert">{message}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { padding: 24, paddingTop: 64, gap: 12 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 12 },
  button: { borderWidth: 1, borderRadius: 8, padding: 12, alignItems: 'center' },
});
