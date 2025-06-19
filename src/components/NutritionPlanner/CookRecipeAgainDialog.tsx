import React from 'react';
import { View, Text } from 'react-native';
import { Dialog, Portal, Button, Paragraph } from 'react-native-paper';

interface CookRecipeAgainDialogProps {
  visible: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function CookRecipeAgainDialog({
  visible,
  onConfirm,
  onCancel,
}: CookRecipeAgainDialogProps) {
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCancel}>
        <Dialog.Title>Rezept erneut kochen</Dialog.Title>
        <Dialog.Content>
          <Paragraph>
            Möchtest du dieses Rezept wirklich noch einmal als gekocht
            markieren?
          </Paragraph>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onCancel}>Abbrechen</Button>
          <Button onPress={onConfirm}>Ja, erneut kochen</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
