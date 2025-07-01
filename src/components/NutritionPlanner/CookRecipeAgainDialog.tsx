import React from 'react';
import { Portal, Dialog, Paragraph } from 'react-native-paper';
import { StyleSheet } from 'react-native';
import SecondaryButton from '../SecondaryButton';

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
      <Dialog visible={visible} style={styles.card} onDismiss={onCancel}>
        <Dialog.Title style={styles.title}>Rezept erneut kochen</Dialog.Title>
        <Dialog.Content style={styles.content}>
          <Paragraph style={styles.text}>
            Möchtest du dieses Rezept wirklich noch einmal als gekocht
            markieren?
          </Paragraph>
        </Dialog.Content>
        <Dialog.Actions style={styles.buttonGroup}>
          <SecondaryButton onPress={onCancel} title="Abbrechen" />
          <SecondaryButton
            onPress={onConfirm}
            title="Ja"
            labelstyle={styles.confirmLabel}
            style={styles.confirmButton}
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
  confirmButton: {
    backgroundColor: '#617782',
    paddingHorizontal: 10,
  },
  confirmLabel: {
    color: 'white',
  },
});
