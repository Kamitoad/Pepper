import React, { useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';

export default function SecondaryButton({ title = 'Helo', onPress }) {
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
                onPress={() => console.log('Logging in')}
                labelStyle={styles.buttonLabel}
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
        width: '75%',
        borderRadius: 22,
        borderColor: '#111c2d',
        borderWidth: 3.5,
        borderBottomWidth: 10,
        borderStyle: 'solid',
        backgroundColor: '#ecdfd8',
        paddingVertical: 6,
    },
    buttonLabel: {
        fontSize: 18,
        color: 'black',
    },
});
