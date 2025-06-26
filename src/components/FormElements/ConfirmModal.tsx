// src/components/FormElements/ConfirmModal.tsx
import React from 'react';
import { Modal, View, Text, StyleSheet, Dimensions } from 'react-native';
import { IconButton } from 'react-native-paper';
import SecondaryButton from '../SecondaryButton';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmModal({
  visible,
  title,
  message,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          {/* Close icon in top-right corner */}
          <IconButton
            icon="close"
            size={30}
            onPress={onCancel}
            style={styles.closeButton}
          />
          {/* Modal title */}
          <Text style={styles.title}>{title}</Text>
          {/* Modal message */}
          <Text style={styles.message}>{message}</Text>
          {/* Action buttons */}
          <View style={styles.buttonRow}>
            <SecondaryButton title="Abbrechen" onPress={onCancel} />
            <SecondaryButton
              title="Ja"
              onPress={onConfirm}
              style={{ backgroundColor: '#b58763' }}
            />
          </View>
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
    width: '90%',
    maxHeight: '90%',
    backgroundColor: '#d4b8a8',
    padding: 25,
    alignItems: 'center',
    position: 'relative',
    borderWidth: 5,
    borderColor: '#111c2d',
    borderStyle: 'solid',
    borderRadius: 28,
  },
  closeButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#b58763',
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#111c2d',
    borderStyle: 'solid',
  },
  title: {
    fontSize: 30,
    marginBottom: 10,
    fontFamily: 'serif',
    fontWeight: 'bold',
    color: '#111c2d',
    textAlign: 'center',
  },
  message: {
    fontSize: 17,
    textAlign: 'center',
    fontFamily: 'Roboto',
    marginVertical: 10,
    lineHeight: 22,
    color: '#111c2d',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 16,
  },
});
