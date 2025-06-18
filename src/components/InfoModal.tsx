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
  ScrollView,
} from 'react-native';
import { IconButton, Button } from 'react-native-paper';

export interface InfoModalPage {
  text: string;
  images?: any[];
}

interface InfoModalProps {
  visible: boolean;
  onClose: () => void;
  pages: InfoModalPage[];
}

export default function InfoModal({ visible, onClose, pages }: InfoModalProps) {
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
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 20,
      onPanResponderMove: Animated.event([null, { dx: pan }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 50) {
          goToPrev();
        } else if (gestureState.dx < -50) {
          goToNext();
        }
        Animated.spring(pan, {
          toValue: 0,
          useNativeDriver: false,
        }).start();
      },
    }),
  ).current;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <ScrollView
            contentContainerStyle={styles.content}
            {...panResponder.panHandlers}
            scrollEnabled={false}
          >
            {page.images?.map((img, i) => (
              <Image key={i} source={img} style={styles.image} />
            ))}

            <Text style={styles.text}>{page.text}</Text>

            <Text style={styles.counter}>
              {pageIndex + 1} / {total}
            </Text>

            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={goToPrev}
                disabled={pageIndex === 0}
              >
                Zurück
              </Button>
              <Button
                mode="contained"
                onPress={pageIndex === total - 1 ? onClose : goToNext}
              >
                {pageIndex === total - 1 ? 'Fertig' : 'Weiter'}
              </Button>
            </View>
          </ScrollView>

          <IconButton
            icon="close"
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
  modal: {
    width: '90%',
    maxHeight: '85%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    position: 'relative',
  },
  content: {
    alignItems: 'center',
  },
  image: {
    width: Dimensions.get('window').width * 0.7,
    height: 160,
    resizeMode: 'contain',
    marginBottom: 10,
  },
  text: {
    fontSize: 16,
    textAlign: 'center',
    marginVertical: 10,
    lineHeight: 22,
  },
  counter: {
    fontSize: 14,
    color: '#666',
    marginTop: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  closeButton: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
});
