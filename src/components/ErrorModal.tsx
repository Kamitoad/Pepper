import React from 'react';
import { Modal, View, Text, StyleSheet } from 'react-native';
import { IconButton } from 'react-native-paper';
import SecondaryButton from './SecondaryButton';

interface ErrorModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  testID?: string;
}

export default function ErrorModal({
  visible,
  onClose,
  title = 'Fehler',
  message,
  testID,
}: ErrorModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
      testID={testID}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <SecondaryButton
            onPress={onClose}
            title="Schließen"
            style={{ marginTop: 20, backgroundColor: '#b58763' }}
          />

          <IconButton
            icon="close"
            size={28}
            onPress={onClose}
            iconColor={'#111c2d'}
            style={styles.closeButton}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: '85%',
    backgroundColor: '#d4b8a8',
    padding: 24,
    borderRadius: 20,
    borderWidth: 4,
    borderColor: '#b00020',
    alignItems: 'center',
    position: 'relative',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#b00020',
    textAlign: 'center',
    marginBottom: 12,
  },
  message: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    lineHeight: 22,
  },
  closeButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#b58763',
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#111c2d',
  },
});
