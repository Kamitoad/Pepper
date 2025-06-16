// src/components/DuplicateConfirmDialog.tsx

import React from 'react';
import { Portal, Dialog, Text, Button } from 'react-native-paper';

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
  title = 'Doppelte Rezepte',
  message = 'Dieses Rezept ist bereits in deiner Einkaufsliste. Möchtest du es trotzdem hinzufügen?',
}: Props) {
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCancel}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <Text>{message}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onCancel} color="#000000">
            Nein
          </Button>
          <Button onPress={onConfirm} color="#000000">
            Ja
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
