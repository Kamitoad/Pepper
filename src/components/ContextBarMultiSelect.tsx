import React, { useEffect, useRef } from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  Animated,
  ViewStyle,
  Alert,
} from 'react-native';
import { Text, Icon } from 'react-native-paper';
import { router } from 'expo-router';
import ContextBarButton from './ContextBarButton';
import { deleteTodos } from '../services/Todos';

interface Props {
  visible: boolean;
  selectedCount: number;
  selectedIds: number[];
  onDelete?: () => void;
  onCancel?: () => void;
  style?: ViewStyle;
  weekplanner?: boolean;
  onEdit?: (id: number) => void;
}

export default function ContextBarMultiSelect({
  selectedCount,
  selectedIds,
  onDelete = () => {},
  onEdit,
  onCancel,
  visible,
  style,
  weekplanner = false,
}: Readonly<Props>) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [opacity, visible]);

  return (
    <Animated.View
      style={[
        styles.container,
        style,
        {
          opacity,
          pointerEvents: visible ? 'auto' : 'none',
        },
      ]}
    >
      <TouchableOpacity onPress={onCancel}>
        <Icon source="close" color="white" size={40} />
      </TouchableOpacity>

      <Text style={styles.counter}>{selectedCount} Ausgewählt</Text>
      {selectedCount === 1 && (
        <ContextBarButton
          onPress={() => {
            if (weekplanner) {
              onEdit?.(selectedIds[0]);
            } else {
              router.push({
                pathname: './todoForm',
                params: { todoId: String(selectedIds[0]) },
              });
            }
          }}
          icon="pencil"
          iconColor="black"
        />
      )}
      <ContextBarButton
        onPress={() => {
          if (weekplanner) {
            Alert.alert(
              'Löschen bestätigen',
              'Möchtest du die ausgewählten Todos wirklich löschen?',
              [
                {
                  text: 'Abbrechen',
                  style: 'cancel',
                },
                {
                  text: 'Löschen',
                  style: 'destructive',
                  onPress: async () => {
                    onDelete?.();
                  },
                },
              ],
              { cancelable: true },
            );
          } else {
            Alert.alert(
              'Löschen bestätigen',
              'Möchtest du die ausgewählten Todos wirklich löschen?',
              [
                {
                  text: 'Abbrechen',
                  style: 'cancel',
                },
                {
                  text: 'Löschen',
                  style: 'destructive',
                  onPress: async () => {
                    await deleteTodos(selectedIds);
                    onDelete?.(); // wichtig: damit TodoRead reagieren kann
                  },
                },
              ],
              { cancelable: true },
            );
          }
        }}
        icon="trash-can"
        iconColor="black"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1200,
    backgroundColor: '#617782',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomColor: '#111c2d',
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
