import React, {useEffect, useRef} from 'react';
import {Animated, Image, StyleSheet} from 'react-native';
import {Button} from 'react-native-paper';

export default function DashboardIcon({imageUrl, onPress, disabled = false}) {
    const scale = useRef(new Animated.Value(1)).current;
    const images = {
        todo: require('../assets/todo.png'),
        calender: require('../assets/calender.png'),
        apple: require('../assets/apple.png'),
        controller: require('../assets/controller.png'),
    }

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
        <Animated.View style={{transform: [{scale}]}}>
            <Button
                mode="contained"
                onPress={() => console.log('Logging in')}
                disabled={disabled}
                style={[
                    styles.dashboardIcon,
                    disabled && styles.disabledButton
                ]}                onPressIn={onPressIn}
                onPressOut={onPressOut}
            >
                <Image source={image}></Image>
            </Button>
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
    },
    disabledButton: {
        backgroundColor: '#a0a0a0'
    },
});
