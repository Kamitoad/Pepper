import React from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { Icon } from 'react-native-paper';

interface CustomInputProps extends TextInputProps {
  showSearchIcon?: boolean;
}

export default function CustomInputfield({
  showSearchIcon = false,
  ...props
}: CustomInputProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.inputWrapper}>
        {showSearchIcon && <Icon source="magnify" size={30} color="#111c2d" />}

        <TextInput
          placeholderTextColor="#111c2d"
          {...props}
          style={styles.input}
          selectionColor="#b58763"
          testID={props.testID}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#ecdfd8',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#000',
    paddingVertical: 10,
  },
});
