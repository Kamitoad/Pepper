import React, { useRef } from 'react';
import {
  TouchableWithoutFeedback,
  Animated,
  StyleSheet,
  View,
} from 'react-native';
import { Icon } from 'react-native-paper';

interface Props {
  onPress: () => void;
  style?: any;
}

const SIZE = 70;

export default function TowerFab({ onPress, style }: Readonly<Props>) {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 3,
      tension: 60,
    }).start();
    onPress();
  };

  return (
    <Animated.View
      style={[
        styles.wrapper,
        style,
        { transform: [{ scale }, { rotate: '45deg' }] },
      ]}
    >
      <View
        style={[
          styles.shadow,
          {
            backgroundColor: '#111c2d',
            top: 8,
            left: 7.5,
            borderRadius: 13,
          },
        ]}
      />
      <View
        style={[
          styles.shadow,
          {
            backgroundColor: '#b58763',
            top: 5,
            left: 4.5,
            borderRadius: 11.5,
          },
        ]}
      />

      <TouchableWithoutFeedback onPressIn={onPressIn} onPressOut={onPressOut}>
        <View style={styles.button}>
          <View style={styles.iconWrapper}>
            <Icon source="eiffel-tower" size={48} color="#111c2d" />
          </View>
        </View>
      </TouchableWithoutFeedback>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 30,
    width: SIZE + 6,
    height: SIZE + 6,
    position: 'absolute',
    bottom: 30,
    right: 30,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  shadow: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: 20,
    zIndex: 0,
  },
  button: {
    width: SIZE,
    height: SIZE,
    backgroundColor: '#617782',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 3,
    borderColor: '#111c2d',
    zIndex: 1,
  },
  iconWrapper: {
    transform: [{ rotate: '-45deg' }],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
