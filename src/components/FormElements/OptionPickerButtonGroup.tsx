import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';

interface Props {
  options: string[];
  selected: string;
  onSelect?: (value: string) => void;
}

export default function OptionPickerButtonGroup({options, selected, onSelect}: Readonly<Props>) {
  return (
    <View style={styles.group}>
      {options.map((option) => (
        <TouchableOpacity
          key={option}
          onPress={() => onSelect(option)}
          style={[
            styles.button,
            selected === option && styles.buttonActive,
          ]}
        >
          <Text style={selected === option ? styles.textActive : styles.text}>
            {option.charAt(0).toUpperCase() + option.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 12,
  },
  button: {
    flex: 1, // Gleichmäßige Verteilung
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 22,
    borderColor: '#111c2d',
    borderWidth: 3,
    borderBottomWidth: 6,
    backgroundColor: '#ecdfd8',
    marginHorizontal: 4,
  },
  buttonActive: {
    backgroundColor: '#c39e7d',
  },
  text: {
    fontSize: 16,
    color: '#222',
    fontWeight: '500',
  },
  textActive: {
    fontSize: 16,
    color: '#000',
    fontWeight: '700',
  },
});
