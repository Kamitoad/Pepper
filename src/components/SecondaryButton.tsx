import React, { useRef } from 'react';
import { Animated, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Button } from 'react-native-paper';
import { textStyles } from "../styles/fontStyles";

interface SecondaryButtonProps {
    title?: string;
    color?: string;
    onPress: () => void;
    paddingX?: number;
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
}

export default function SecondaryButton(
  {
      title = 'Hello',
      color = "#ecdfd8",
      onPress,
      paddingX = 0,
      disabled = false,
      style,
  }: SecondaryButtonProps) {
    const scale = useRef(new Animated.Value(1)).current;

    const onPressIn = () => {
        Animated.spring(scale, {
            toValue: 0.95,
            useNativeDriver: true,
        }).start();
    };

    const onPressOut = () => {
        Animated.spring(scale, {
            toValue: 1,
            friction: 3,
            tension: 40,
            useNativeDriver: true,
        }).start();

        onPress();
    };

    return (
      <Animated.View style={{ transform: [{ scale }] }}>
        <Button
          mode="contained"
          disabled={disabled}
          labelStyle={[
            textStyles.secondaryButtonFont,
            disabled && { color: '#7a7a7a' } // Textfarbe ausgrauen
          ]}
          style={[
            styles.button,
            {
              backgroundColor: disabled ? '#c0c0c0' : color,
              borderColor: disabled ? '#a0a0a0' : '#111c2d',
              paddingHorizontal: paddingX,
            },
            style,
          ]}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
        >
          {title}
        </Button>
      </Animated.View>
    );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'center',
    borderRadius: 22,
    borderColor: '#111c2d',
    borderWidth: 3.5,
    borderBottomWidth: 10,
    borderStyle: 'solid',
    paddingVertical: 6,
  },
});
