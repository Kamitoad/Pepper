import React from 'react';
import {TouchableOpacity, StyleSheet} from 'react-native';
import {useRouter} from 'expo-router';
import {Icon} from "react-native-paper";

export default function BackButton(
  {
    style = {},
    iconSize = 40,
  }: {
    style?: object;
    iconSize?: number;
    imageSource?: any;
  }) {
  const router = useRouter();

  return (
    <TouchableOpacity
      onPress={() => router.back()}
      style={[styles.button, style]}
    >
      <Icon source="arrow-left" size={60} color="#000" />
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
