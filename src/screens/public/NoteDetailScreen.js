import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';

export default function NoteDetailScreen({ route }) {
  const { note } = route.params || { note: { title: 'Ghi chú mới', date: '', summary: '' } };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{note.title}</Text>
      <Text style={styles.date}>{note.date}</Text>
      <Text style={styles.content}>{note.summary}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 8,
  },
  date: {
    fontSize: 12,
    color: '#888',
    marginBottom: 20,
  },
  content: {
    fontSize: 16,
    lineHeight: 24,
    color: '#444',
  },
});
