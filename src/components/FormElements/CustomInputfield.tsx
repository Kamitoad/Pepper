import React from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';

export default function CustomInputfield(props: TextInputProps) {
  return (
    <View style={styles.wrapper}>
      <TextInput
        placeholderTextColor="#111c2d"
        {...props}
        testID={props.testID}
        style={[styles.input, props.style]}
        selectionColor="#b58763"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  input: {
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#ecdfd8',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#000',
  },
});
