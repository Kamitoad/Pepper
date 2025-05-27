import React, { useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ViewStyle,
} from 'react-native';
import { Text, Icon } from 'react-native-paper';
import { router } from 'expo-router';
import ContextBarButton from './ContextBarButton';

interface Props {
  visible: boolean;
  selectedCount: number;
  selectedIds: number[];
  onDelete?: () => void;
  onCancel?: () => void;
  style?: ViewStyle;
}

export default function ContextBarMultiSelect({
  selectedCount,
  selectedIds,
  onDelete = () => {},
  onCancel,
  visible,
  style,
}: Props) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [visible]);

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
          onPress={() =>
            router.push({
              pathname: './todoForm',
              params: { todoId: String(selectedIds[0]) },
            })
          }
          icon="pencil"
          iconColor="black"
        />
      )}
      <ContextBarButton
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
