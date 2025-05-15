import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TextInput, useTheme } from 'react-native-paper';

interface SearchFieldProps {
    /** Aktueller Suchtext */
    value: string;
    /** Callback bei Textänderung */
    onChangeText: (text: string) => void;
    /** Platzhalter-Text */
    placeholder?: string;
}

export default function SearchField({
                                        value,
                                        onChangeText,
                                        placeholder = 'Suche...',
                                    }: SearchFieldProps) {
    const theme = useTheme();

    return (
        <View style={styles.container}>
            <TextInput
                mode="outlined"
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                outlineColor="rgba(0, 0, 0, 0.54)"
                activeOutlineColor="#03DAC4"
                selectionColor={theme.colors.primary}
                style={[
                    styles.input,
                    { backgroundColor: theme.colors.surface },
                ]}
                dense
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 10,
        paddingHorizontal: 20,
    },
    input: {
        borderRadius: 22,
        borderColor: '#111c2d',
        borderWidth: 3.5,
        borderBottomWidth: 10,
        paddingVertical: 6,
    },
});
