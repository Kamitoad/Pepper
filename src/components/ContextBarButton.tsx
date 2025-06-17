import React, { useRef, useEffect } from 'react';
import { Animated, StyleSheet, TouchableOpacity } from 'react-native';
import { Icon } from 'react-native-paper';

interface Props {
  icon: string;
  onPress?: () => void;
  disabled?: boolean;
  size?: number;
  iconColor?: string;
  testID?: string;
}

export default function ContextBarButton({
  icon,
  onPress,
  disabled = false,
  size = 48,
  iconColor = 'white',
  testID,
}: Readonly<Props>) {
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!disabled) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseScale, {
            toValue: 1.04,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseScale, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [disabled]);

  const onPressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
    onPress();
  };

  const combinedScale = Animated.multiply(pulseScale, pressScale);

  return (
    <Animated.View style={{ transform: [{ scale: combinedScale }] }}>
      <TouchableOpacity
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={disabled}
        testID={testID}
        style={[
          styles.button,
          { width: size, height: size, borderRadius: 9999 },
          disabled && styles.disabledButton,
        ]}
      >
        <Icon source={icon} color={iconColor} size={size * 0.5} />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#b58763',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#111c2d',
    marginHorizontal: 6,
  },
  disabledButton: {
    backgroundColor: '#aaa',
    borderColor: '#888',
  },
});
