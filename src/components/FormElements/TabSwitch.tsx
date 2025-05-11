import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  active: 'aufgabe' | 'habit';
  onChange: (tab: 'aufgabe' | 'habit') => void;
}

export default function TabSwitch({ active, onChange }: Readonly<Props>) {
  return (
    <View style={styles.container}>
      {['aufgabe', 'habit'].map((tab) => {
        const isActive = active === tab;
        return (
          <TouchableOpacity
            key={tab}
            style={styles.tab}
            onPress={() => onChange(tab as 'aufgabe' | 'habit')}
          >
            <Text style={[styles.label, isActive && styles.activeLabel]}>
              {tab === 'aufgabe' ? 'Aufgabe' : 'Habit'}
            </Text>
            <View style={[styles.underline, !isActive && styles.invisible]} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 3,
    borderColor: '#111c2d',
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 20,
    backgroundColor: '#d4b8a8',
    alignSelf: 'center',
    width: '110%',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111c2d',
  },
  activeLabel: {
    fontWeight: '700',
  },
  underline: {
    height: 2,
    width: '60%',
    backgroundColor: '#111c2d',
    marginTop: 4,
  },
  invisible: {
    backgroundColor: 'transparent',
  },
});