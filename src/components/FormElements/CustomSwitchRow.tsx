import React, { useEffect, useRef } from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';

interface Props {
  label: string;
  value: boolean;
  onToggle: (val: boolean) => void;
}

export default function CustomBooleanSwitchRow({ label, value, onToggle }: Readonly<Props>) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [value]);

  const onPressIn = () => {
    onToggle(!value);
    Animated.spring(pressScale, {
      toValue: 0.9,
      speed: 30,
      bounciness: 0,
      useNativeDriver: false,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      speed: 20,
      bounciness: 0,
      useNativeDriver: false,
    }).start();
  };

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 28],
  });

  const backgroundColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#f3e6dd', '#D4B8A8'],
  });

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPressIn={onPressIn} onPressOut={onPressOut}>
        <Animated.View style={[styles.switchOuter, { backgroundColor }]}>
          <Animated.View
            style={[
              styles.switchThumb,
              {
                transform: [
                  { translateX },
                  { scale: pressScale },
                ],
              },
            ]}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 3,
    borderColor: '#111c2d',
    borderRadius: 16,
    backgroundColor: '#ecdfD8',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  switchOuter: {
    width: 60,
    height: 34,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#ecdfD8',
    padding: 4,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 24,
    backgroundColor: '#b58763',
    borderWidth: 3,
    borderColor: '#000',
    position: 'absolute',
  },
});
