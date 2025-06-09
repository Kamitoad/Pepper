import React from 'react';
import { View, StyleSheet, Text, ScrollView, Dimensions } from 'react-native';
import {
  Checkbox,
  Card,
  Title,
  DefaultTheme,
  Provider as PaperProvider,
  Button,
} from 'react-native-paper';
import { AggregatedIngredient } from '../../services/nutritionPlanner/nutritionPlannerUtils';
import type { PurchaseMap } from '../../services/PurchasedUtils';

interface Props {
  listId: string;
  title: string;
  items: AggregatedIngredient[];
  purchased: PurchaseMap;
  toggle: (name: string, unit: string, amount: number) => Promise<void>;
  onClear?: () => void;
}

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#000000',
    text: '#000000',
    placeholder: '#666666',
    background: '#FFFFFF',
  },
};

export default function ShoppingListCard({
  listId,
  title,
  items,
  purchased,
  toggle,
  onClear,
}: Props) {
  const { height } = Dimensions.get('window');
  const maxHeight = height * 0.7;

  // Sort items alphabetically by name
  const sortedItems = [...items].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <PaperProvider theme={theme}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>{title}</Title>
          {sortedItems.length === 0 ? (
            <Text style={styles.emptyMessage}>
              deine Einkaufsliste ist leer
            </Text>
          ) : (
            <ScrollView style={[styles.list, { maxHeight }]}>
              {sortedItems.map(i => {
                const [[unit, reqAmount]] = Object.entries(i.quantities);
                const boughtAmount = purchased[i.name]?.[unit] || 0;
                const checked = boughtAmount >= reqAmount;
                const suffix =
                  boughtAmount > 0 && boughtAmount < reqAmount
                    ? ` (${boughtAmount} ${unit} gekauft)`
                    : '';

                return (
                  <View key={i.name} style={styles.row}>
                    <Checkbox
                      status={checked ? 'checked' : 'unchecked'}
                      onPress={() => toggle(i.name, unit, reqAmount)}
                    />
                    <View style={styles.texts}>
                      <Text style={styles.name}>
                        {i.name}: {reqAmount} {unit}
                        {suffix}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
          {onClear && (
            <Button
              mode="outlined"
              onPress={onClear}
              style={styles.clearButton}
            >
              Liste leeren
            </Button>
          )}
        </Card.Content>
      </Card>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '90%',
    alignSelf: 'center',
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  title: {
    color: '#000000',
    marginBottom: 8,
  },
  emptyMessage: {
    color: '#666666',
    fontStyle: 'italic',
    textAlign: 'center',
    marginVertical: 16,
  },
  list: {
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  texts: {
    marginLeft: 8,
    flex: 1,
  },
  name: {
    fontSize: 16,
    color: '#000000',
  },
  qty: {
    fontSize: 14,
    color: '#333333',
  },
  clearButton: {
    marginTop: 8,
    borderColor: '#000',
  },
});
