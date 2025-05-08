import React, { useRef } from 'react';
import { Animated, ImageBackground, StyleSheet, View } from 'react-native';

export default function CustomImageBackground({ children, imageUrl, darken = false }) {
  const scale = useRef(new Animated.Value(1)).current;

  const images = {
    bgLong: require('../assets/bgLong.png'),
    bgStandard: require('../assets/bg.png'),
  };

  const image = images[imageUrl.replace('Dark', '')] || images.bgStandard;

  return (
    <Animated.View style={{ transform: [{ scale }], flex: 1 }}>
      <ImageBackground
        source={image}
        resizeMode="cover"
        style={styles.background}
      >
        {darken && <View style={styles.overlay} />}

        <View style={styles.content}>
          {children}
        </View>
      </ImageBackground>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    zIndex: 1,
  },
  content: {
    flex: 1,
    zIndex: 2,
    position: 'relative',
  },
});