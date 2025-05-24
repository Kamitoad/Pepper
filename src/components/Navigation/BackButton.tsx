import React from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Icon } from 'react-native-paper';

interface Props {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
  arrowColor?: string;
}

export default function BackButton({
  onPress,
  style = {},
  iconSize = 60,
  arrowColor = '#000',
}: Props) {
  const router = useRouter();

  return (
    <TouchableOpacity
      onPress={onPress ?? (() => router.back())}
      style={[styles.button, style]}
    >
      <Icon source="arrow-left" size={iconSize} color={arrowColor} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    top: 20,
    left: 10,
    zIndex: 1000,
  },
});
