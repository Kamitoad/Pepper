import React, {useEffect, useRef, useState} from 'react';
import {Dimensions, StyleSheet, View} from 'react-native';
import { Button, Text } from 'react-native-paper';
import {textStyles} from "../styles/fontStyles";
import {reload} from "expo-router/build/global-state/routing";

export default function SelectButton({ title = 'Hello', onPress, isSelected = false }) {
    const [buttonIsSelected, setButtonIsSelected] = useState(isSelected)

    useEffect(() => {
        setButtonIsSelected(isSelected);
    }, [isSelected]);

    const onPressOut = () => {
        setButtonIsSelected(!buttonIsSelected);
        onPress();
    };

    return (
        <View style={styles.container}>
            <Button
                mode="text"
                labelStyle={styles.selectButtonLabel}
                style={buttonIsSelected == true ? styles.selectedButton : styles.selectButton}
                onPress={onPressOut}
            >
                _
            </Button>
            <Text onPress={onPressOut} variant="labelMedium" style={textStyles.selectButtonFontLg}>{title}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        marginTop: 25,
        alignItems: 'center',
        justifyContent: 'space-between',
        alignSelf: 'center',
        borderRadius: 22,
        borderColor: '#111c2d',
        borderWidth: 3.5,
        borderStyle: 'solid',
        backgroundColor: '#ecdfd8',
        paddingVertical: 10,
        gap: 20,
        paddingHorizontal: 20,
        width: Dimensions.get('window').width / 1.6,
    },
    selectButton: {
        borderColor: '#111c2d',
        width: 5,
        borderWidth: 3,
        borderRadius: 100,
        paddingVertical: 8,
        borderStyle: 'solid',
        backgroundColor: '#b58763',
    },
    selectedButton: {
        borderColor: '#111c2d',
        width: 5,
        borderWidth: 3,
        borderRadius: 100,
        paddingVertical: 8,
        borderStyle: 'solid',
        backgroundColor: '#617782',
    },
    selectButtonLabel: {
        color: 'transparent',
        fontSize: 1,
    },
});
