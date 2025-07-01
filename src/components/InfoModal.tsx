import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Image,
  Dimensions,
  Animated,
  PanResponder,
} from 'react-native';
import { IconButton, Button } from 'react-native-paper';
import SecondaryButton from './SecondaryButton';

export interface InfoModalPage {
  title: string;
  text: string;
  images?: any[];
}

interface InfoModalProps {
  visible: boolean;
  onClose: () => void;
  pages: InfoModalPage[];
  testID?: string;
}

export default function InfoModal({
  visible,
  onClose,
  pages,
  testID,
}: InfoModalProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const total = pages.length;
  const page = pages[pageIndex];

  const pan = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) setPageIndex(0);
  }, [visible]);

  const goToNext = () => {
    if (pageIndex < total - 1) setPageIndex(prev => prev + 1);
  };

  const goToPrev = () => {
    if (pageIndex > 0) setPageIndex(prev => prev - 1);
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 30;
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 50) {
          goToPrev();
        } else if (gestureState.dx < -50) {
          goToNext();
        }
      },
    }),
  ).current;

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
          <View style={styles.content} {...panResponder.panHandlers}>
            <Text style={styles.title}>{page.title}</Text>

            {page.images?.map((img, i) => (
              <Image key={i} source={img} style={styles.image} />
            ))}

            <Text style={styles.text}>{page.text}</Text>

            <Text style={styles.counter}>
              {pageIndex + 1} / {total}
            </Text>

            <View style={styles.buttonRow}>
              {total > 1 && (
                <SecondaryButton
                  onPress={goToPrev}
                  disabled={pageIndex === 0}
                  title="Zurück"
                />
              )}
              <SecondaryButton
                onPress={pageIndex === total - 1 ? onClose : goToNext}
                title={pageIndex === total - 1 ? 'Fertig' : 'Weiter'}
                style={{ backgroundColor: '#b58763' }}
              />
            </View>
          </View>

          <IconButton
            icon="close"
            size={30}
            onPress={onClose}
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
  title: {
    fontSize: 30,
    marginBottom: 10,
    fontFamily: 'serif',
    fontWeight: 'bold',
    color: '#111c2d',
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
  content: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: Dimensions.get('window').width * 0.7,
    height: 260,
    resizeMode: 'contain',
    marginBottom: 10,
  },
  text: {
    fontSize: 17,
    textAlign: 'center',
    fontFamily: 'Roboto',
    marginVertical: 10,
    lineHeight: 22,
  },
  counter: {
    fontSize: 18,
    color: '#111c2d',
    fontWeight: 'bold',
    marginTop: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 50,
    marginTop: 16,
  },
  closeButton: {
    position: 'absolute',
    top: 0,
    color: '#111c2d',
    backgroundColor: '#b58763',
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#111c2d',
    borderStyle: 'solid',
    right: 0,
  },
});
