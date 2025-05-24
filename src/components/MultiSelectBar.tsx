import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text, Icon } from 'react-native-paper';
import { router } from 'expo-router';

interface Props {
  selectedCount: number;
  selectedIds: number[];
  onDelete: () => void;
  onCancel: () => void;
}

export default function TodoActionBar({
  selectedCount,
  selectedIds,
  onDelete,
  onCancel,
}: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onCancel}>
        <Icon source="close" color="white" size={40} />
      </TouchableOpacity>

      <Text style={styles.counter}>{selectedCount} Ausgewählt</Text>

      {selectedCount === 1 && (
        <TouchableOpacity
          onPress={() =>
            router.push({
              pathname: './todoForm',
              params: { todoId: String(selectedIds[0]) },
            })
          }
          style={[{ marginRight: 20 }]}
        >
          <Icon source="pencil" color="white" size={30} />
        </TouchableOpacity>
      )}

      <TouchableOpacity onPress={onDelete}>
        <Icon source="trash-can" color="white" size={30} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute', // überlagert den Content
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999, // ganz oben
    backgroundColor: '#617782',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomColor: 'white',
    borderBottomWidth: 3,
  },

  counter: {
    flex: 1,
    color: 'white',
    fontSize: 20,
    marginStart: 25,
  },
  cancelIcon: {
    marginLeft: 12,
  },
});
