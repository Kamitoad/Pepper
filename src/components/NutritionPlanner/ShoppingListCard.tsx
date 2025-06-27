import React from 'react';
import { View, StyleSheet, Text, ScrollView, Dimensions } from 'react-native';
import {
  Card,
  DefaultTheme,
  Provider as PaperProvider,
  Button,
  TouchableRipple,
  Icon,
} from 'react-native-paper';
import { AggregatedIngredient } from '../../services/nutritionPlanner/nutritionPlannerUtils';
import type { PurchaseMap } from '../../services/nutritionPlanner/PurchasedUtils';
import SecondaryButton from '../SecondaryButton';
import { addNutritionItemCurrency } from '../../services/currency';
import { addNutritionItemStatistic } from '../../services/statistic';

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
  },
};

async function addCurrency(checked) {
  await addNutritionItemCurrency(checked);
  await addNutritionItemStatistic(checked);
}

export default function ShoppingListCard({
  listId,
  title,
  items,
  purchased,
  toggle,
  onClear,
}: Props) {
  const sortedItems = [...items].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <PaperProvider theme={theme}>
      <Card style={styles.card}>
        <Card.Content style={{ flexGrow: 1, flexShrink: 1 }}>
          <View style={styles.cardHeader}>
            <Text style={styles.title}>{title}</Text>
          </View>

          {sortedItems.length === 0 ? (
            <Text style={styles.emptyMessage}>
              Deine Einkaufsliste ist leer
            </Text>
          ) : (
            <View style={styles.listWrapper}>
              <ScrollView
                style={styles.list}
                contentContainerStyle={{ paddingBottom: 12 }}
              >
                {sortedItems.map(i => {
                  const [[unit, reqAmount]] = Object.entries(i.quantities);
                  const boughtAmount = purchased[i.name]?.[unit] || 0;
                  const checked = boughtAmount >= reqAmount;

                  const suffix =
                    boughtAmount > 0 && boughtAmount !== reqAmount
                      ? ` (${boughtAmount} ${unit} gekauft)`
                      : '';

                  return (
                    <TouchableRipple
                      key={i.name}
                      onPress={async () => {
                        // toggle purchase state
                        await toggle(i.name, unit, reqAmount);
                        // if it was just checked off, add currency
                        addCurrency(checked);
                      }}
                      rippleColor="rgba(0, 0, 0, .1)"
                      style={checked ? styles.rowChecked : styles.row}
                      borderless={false}
                    >
                      <View style={styles.rowContent}>
                        <View style={styles.cardButton}>
                          <Button
                            compact
                            style={
                              checked ? styles.buttonChecked : styles.button
                            }
                            labelStyle={[
                              checked ? styles.xVisible : styles.xHidden,
                              { fontSize: 23 },
                            ]}
                          >
                            {checked ? (
                              <Icon size={20} source="check" />
                            ) : (
                              <Icon size={20} source="check" color="#b58763" />
                            )}
                          </Button>
                        </View>
                        <View style={styles.texts}>
                          <Text style={styles.name}>
                            {i.name}: {reqAmount} {unit}
                            {suffix}
                          </Text>
                        </View>
                      </View>
                    </TouchableRipple>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {onClear && (
            <View style={{ marginTop: 6 }}>
              {sortedItems.length !== 0 && (
                <SecondaryButton
                  onPress={onClear}
                  title="Liste leeren"
                  style={{ marginBottom: 6 }}
                />
              )}
            </View>
          )}
        </Card.Content>
      </Card>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '95%',
    padding: 14,
    alignSelf: 'center',
    marginTop: 16,
    marginBottom: 16,
    backgroundColor: '#d4b8a8',
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: 4,
    borderColor: '#111c2d',
    borderStyle: 'solid',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  },
  title: {
    color: '#111c2d',
    fontFamily: 'serif',
    fontWeight: 'bold',
    fontSize: 20,
    marginBottom: 12,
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
    padding: 10,
    backgroundColor: '#ecdfd8',
    borderWidth: 4,
    borderColor: '#111c2d',
    borderStyle: 'solid',
    borderRadius: 20,
  },
  listWrapper: {
    maxHeight: Dimensions.get('window').height * 0.6,
    marginBottom: 8,
  },
  rowChecked: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    padding: 8,
    backgroundColor: '#d4b8a8',
    borderWidth: 4,
    borderColor: '#111c2d',
    borderStyle: 'solid',
    borderRadius: 20,
  },
  texts: {
    marginLeft: 8,
    flex: 1,
  },
  name: {
    fontSize: 18,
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

  cardButton: {
    marginRight: 10,
  },
  button: {
    borderRadius: 28,
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#b58763',
    margin: 0,
    padding: 0,
    minWidth: 0,
  },
  buttonChecked: {
    borderRadius: 28,
    borderWidth: 3,
    borderColor: '#111c2d',
    backgroundColor: '#b58763',
    margin: 0,
    padding: 0,
    minWidth: 0,
  },
  xVisible: {
    color: '#000',
    fontSize: 32,
    textAlign: 'center',
  },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  xHidden: {
    color: 'transparent',
  },
});
