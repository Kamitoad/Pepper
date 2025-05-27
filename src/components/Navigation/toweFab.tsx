import React, { useRef } from 'react';
import {
    TouchableWithoutFeedback,
    Animated,
    StyleSheet,
    View,
    ViewStyle,
    StyleProp,
} from 'react-native';
import { Icon } from 'react-native-paper';

interface Props {
    onPress: () => void;
    style?: StyleProp<ViewStyle>;
}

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
                style, // überschreibt default bottom/right
                { transform: [{ scale }] },
            ]}
        >
            {/* Schattenebenen */}
            <View
                style={[
                    styles.shadow,
                    { backgroundColor: '#111c2d', top: 8, left: 7.5, borderRadius: SIZE / 2 },
                ]}
            />
            <View
                style={[
                    styles.shadow,
                    { backgroundColor: '#b58763', top: 5, left: 4.5, borderRadius: (SIZE - 5) / 2 },
                ]}
            />

            <TouchableWithoutFeedback onPressIn={onPressIn} onPressOut={onPressOut}>
                <View style={styles.button}>
                    <Icon source="eiffel-tower" size={48} color="#111c2d" />
                </View>
            </TouchableWithoutFeedback>
        </Animated.View>
    );
}

const SIZE = 70;

const styles = StyleSheet.create({
    wrapper: {
        width: SIZE + 6,
        height: SIZE + 6,
        position: 'absolute',
        bottom: 30, // Default, kann per style-Prop angepasst werden
        right: 30,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
    },
    shadow: {
        position: 'absolute',
        width: SIZE,
        height: SIZE,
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
});
