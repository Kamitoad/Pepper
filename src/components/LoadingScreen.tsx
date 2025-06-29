import React from 'react';
import { Dimensions, Image, StyleSheet, View } from 'react-native';

export default function LoadingScreen() {
  return (
    <View testID="loading-indicator" style={styles.imageContainer}>
      <Image source={require('../assets/loading.gif')} style={styles.image} />
    </View>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    padding: 20,
    width: 280,
    height: 380,
  },
});
