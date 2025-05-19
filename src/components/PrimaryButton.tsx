import React, { useRef, useEffect } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import {textStyles} from "../styles/fontStyles";

export default function AnimatedPrimaryButton({ title, onPress, disabled = false }) {
    const pulseScale = useRef(new Animated.Value(1)).current;
    const pressScale = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        const pulse = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseScale, {
                    toValue: 1.03,
                    duration: 800,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseScale, {
                    toValue: 1,
                    duration: 800,
                    useNativeDriver: true,
                }),
            ])
        );

        !disabled && pulse.start();
        return () => pulse.stop();
    }, [pulseScale]);

    const onPressIn = () => {
        Animated.spring(pressScale, {
            toValue: 0.95,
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
            <Button
              disabled={disabled}
              mode="contained"
              onPressIn={onPressIn}
              onPressOut={onPressOut}
              labelStyle={[
                  textStyles.primaryButtonFont,
                  disabled && { color: '#7a7a7a' } // ausgegrauter Text
              ]}
              style={[
                  styles.primaryButton,
                  disabled && styles.disabledButton
              ]}
            >
                {title}
            </Button>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    primaryButton: {
        alignSelf: 'center',
        width: '75%',
        marginTop: 30,
        borderRadius: 45,
        borderStyle: 'solid',
        borderWidth: 4,
        borderBottomWidth: 13,
        borderColor: '#111c2d',
        backgroundColor: '#617782',
        paddingVertical: 16,
    },
    disabledButton: {
        backgroundColor: '#a0a0a0',
        borderColor: '#999999',
    },
});
