import React, { useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';

type DashboardIconProps = {
  imageUrl: 'todo' | 'calender' | 'apple' | 'controller';
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
};

export default function DashboardIcon({
  imageUrl,
  onPress,
  disabled = false,
  testID,
}: DashboardIconProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const images = {
    todo: require('../assets/todo.png'),
    calender: require('../assets/calender.png'),
    apple: require('../assets/apple.png'),
    controller: require('../assets/controller.png'),
  };

  const image = images[imageUrl];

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
      <TouchableOpacity
        disabled={disabled}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[styles.dashboardIcon]}
      >
        <View style={styles.content}>
          <Image style={styles.icon} source={image} testID={testID} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dashboardIcon: {
    marginTop: 30,
    width: 160,
    height: 160,
    backgroundColor: '#617782',
    borderRadius: 40,
    borderStyle: 'solid',
    borderColor: '#111c2d',
    borderWidth: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    width: 124,
    height: 124,
    resizeMode: 'contain',
    marginBottom: 10,
  },
  label: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
