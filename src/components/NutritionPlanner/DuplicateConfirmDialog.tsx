// src/components/DuplicateConfirmDialog.tsx

import React from 'react';
import { Portal, Dialog, Text, Button } from 'react-native-paper';
import { StyleSheet } from 'react-native';
import SecondaryButton from '../SecondaryButton';

interface Props {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title?: string;
  message?: string;
}

export default function DuplicateConfirmDialog({
  visible,
  onConfirm,
  onCancel,
  title = 'Doppeltes Rezept',
  message = 'Dieses Rezept ist bereits in deiner Einkaufsliste. Möchtest du es trotzdem hinzufügen?',
}: Props) {
  return (
    <Portal>
      <Dialog visible={visible} style={styles.card} onDismiss={onCancel}>
        <Dialog.Title style={styles.title}>{title}</Dialog.Title>
        <Dialog.Content style={styles.content}>
          <Text style={styles.text}>{message}</Text>
        </Dialog.Content>
        <Dialog.Actions style={styles.buttonGroup}>
          <SecondaryButton onPress={onCancel} title="Nein" />
          <SecondaryButton
            onPress={onConfirm}
            title="Ja"
            labelstyle={{ color: 'white' }}
            paddingX={10}
            style={{ backgroundColor: '#617782' }}
          />
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
const styles = StyleSheet.create({
  card: {
    backgroundColor: '#d4b8a8',
    borderStyle: 'solid',
    borderWidth: 4,
    borderColor: '#111c2d',
  },
  title: {
    fontFamily: 'serif',
    fontWeight: 'bold',
  },
  content: {
    paddingVertical: 24,
  },
  text: {
    fontSize: 16,
  },
  buttonGroup: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
  },
});
