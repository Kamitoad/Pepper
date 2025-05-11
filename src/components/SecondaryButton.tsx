import React, { useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import {textStyles} from "../styles/fontStyles";

let paddingHorizontal: number;
export default function SecondaryButton({ title = 'Hello', onPress, paddingX = 0, disabled = false }) {
    const scale = useRef(new Animated.Value(1)).current;
    paddingHorizontal = paddingX;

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
                labelStyle={textStyles.secondaryButtonFont}
                style={styles.secondaryButton}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
            >
                {title}
            </Button>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    secondaryButton: {
        marginTop: 25,
        alignSelf: 'center',
        borderRadius: 22,
        borderColor: '#111c2d',
        borderWidth: 3.5,
        borderBottomWidth: 10,
        borderStyle: 'solid',
        backgroundColor: '#ecdfd8',
        paddingVertical: 6,
        paddingHorizontal: paddingHorizontal,
    },
});
